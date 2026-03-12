import AVFoundation
import AppKit
import Foundation

enum ExportError: Error {
    case invalidArguments
    case exportSessionUnavailable
    case exportFailed(String)
    case imageGenerationFailed
    case jpegEncodingFailed
}

let args = CommandLine.arguments

guard args.count == 4 else {
    throw ExportError.invalidArguments
}

let inputURL = URL(fileURLWithPath: args[1])
let outputVideoURL = URL(fileURLWithPath: args[2])
let outputPosterURL = URL(fileURLWithPath: args[3])

let asset = AVURLAsset(url: inputURL)

if FileManager.default.fileExists(atPath: outputVideoURL.path) {
    try FileManager.default.removeItem(at: outputVideoURL)
}

if FileManager.default.fileExists(atPath: outputPosterURL.path) {
    try FileManager.default.removeItem(at: outputPosterURL)
}

guard let exportSession = AVAssetExportSession(
    asset: asset,
    presetName: AVAssetExportPresetHighestQuality
) else {
    throw ExportError.exportSessionUnavailable
}

exportSession.outputURL = outputVideoURL
exportSession.outputFileType = .mp4
exportSession.shouldOptimizeForNetworkUse = true

let exportSemaphore = DispatchSemaphore(value: 0)

exportSession.exportAsynchronously {
    exportSemaphore.signal()
}

exportSemaphore.wait()

switch exportSession.status {
case .completed:
    break
case .failed:
    throw ExportError.exportFailed(exportSession.error?.localizedDescription ?? "Unknown export failure")
case .cancelled:
    throw ExportError.exportFailed("Export cancelled")
default:
    throw ExportError.exportFailed("Unexpected export status: \(exportSession.status.rawValue)")
}

let imageGenerator = AVAssetImageGenerator(asset: asset)
imageGenerator.appliesPreferredTrackTransform = true
imageGenerator.maximumSize = CGSize(width: 1600, height: 1600)

let cgImage = try imageGenerator.copyCGImage(at: .zero, actualTime: nil)
let bitmap = NSBitmapImageRep(cgImage: cgImage)

guard let jpegData = bitmap.representation(
    using: .jpeg,
    properties: [.compressionFactor: 0.86]
) else {
    throw ExportError.jpegEncodingFailed
}

try jpegData.write(to: outputPosterURL)

print("video=\(outputVideoURL.path)")
print("poster=\(outputPosterURL.path)")
