import Foundation
import Vision
import AppKit

let args = CommandLine.arguments
if args.count < 2 {
    fputs("usage: ocr-darwin <image_path> [<image_path> ...]\n", stderr)
    exit(1)
}

var allText: [String] = []

for i in 1..<args.count {
    let path = args[i]
    let url = URL(fileURLWithPath: path)
    guard let image = NSImage(contentsOf: url),
          let tiff = image.tiffRepresentation,
          let bitmap = NSBitmapImageRep(data: tiff),
          let cgImage = bitmap.cgImage else {
        continue
    }

    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.usesLanguageCorrection = true

    let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
    do {
        try handler.perform([request])
        if let observations = request.results {
            let lines = observations.compactMap { $0.topCandidates(1).first?.string }
            if !lines.isEmpty {
                if args.count > 2 {
                    allText.append("--- Screen \(i) ---\n" + lines.joined(separator: "\n"))
                } else {
                    allText.append(lines.joined(separator: "\n"))
                }
            }
        }
    } catch {
        fputs("ocr_error: \(error.localizedDescription)\n", stderr)
    }
}

print(allText.joined(separator: "\n\n"))
