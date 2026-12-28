import AppKit
import Foundation

let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let source = root.appendingPathComponent("web/mini")
let palette = CommandLine.arguments.contains("--palette")
let output = root.appendingPathComponent(palette ? "web/palette-sprites" : "web/hover-sprites")
let fm = FileManager.default
try fm.createDirectory(at: output, withIntermediateDirectories: true)
let files = try fm.contentsOfDirectory(at: source, includingPropertiesForKeys: nil)
    .filter { $0.pathExtension == "webp" }.sorted { $0.lastPathComponent < $1.lastPathComponent }
let side = 16, cellWidth = palette ? 96 : 48, cellHeight = palette ? 72 : 36
let pageSize = side * side
var index = [String: Int]()
let temp = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString + ".png")
defer { try? fm.removeItem(at: temp) }
for start in stride(from: 0, to: files.count, by: pageSize) {
    let width = side * cellWidth, height = side * cellHeight
    let ctx = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8,
        bytesPerRow: width * 4, space: CGColorSpaceCreateDeviceRGB(),
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.interpolationQuality = palette ? .high : .low
    for i in start..<min(start + pageSize, files.count) {
        let local = i - start
        let file = files[i]
        index[file.deletingPathExtension().lastPathComponent] = i
        guard let image = NSImage(contentsOf: file),
              let cg = image.cgImage(forProposedRect: nil, context: nil, hints: nil) else { continue }
        let scale = min(Double(cellWidth)/Double(cg.width), Double(cellHeight)/Double(cg.height))
        let w = Double(cg.width)*scale, h = Double(cg.height)*scale
        let x = Double((local % side)*cellWidth) + (Double(cellWidth)-w)/2
        let y = Double(height - (local / side + 1)*cellHeight) + (Double(cellHeight)-h)/2
        ctx.draw(cg, in: CGRect(x:x,y:y,width:w,height:h))
    }
    let bitmap = NSBitmapImageRep(cgImage: ctx.makeImage()!)
    try bitmap.representation(using: .png, properties: [:])!.write(to: temp)
    let process = Process()
    process.executableURL = URL(fileURLWithPath: "/usr/bin/env")
    process.arguments = ["cwebp", "-quiet", "-q", palette ? "58" : "42", "-alpha_q", "55", temp.path,
        "-o", output.appendingPathComponent("\(start/pageSize).webp").path]
    try process.run()
    process.waitUntilExit()
    if process.terminationStatus != 0 { fatalError("cwebp failed") }
}
let data = try JSONSerialization.data(withJSONObject: index, options: [.sortedKeys])
var js = Data("window.courtHoverSprites = ".utf8)
js.append(data)
js.append(Data(";\n".utf8))
let indexFile = root.appendingPathComponent("web/hover-sprites.js")
if palette {
    guard try Data(contentsOf: indexFile) == js else { fatalError("Regenerate the hover sheets before the palette sheets.") }
} else {
    try js.write(to: indexFile)
}
