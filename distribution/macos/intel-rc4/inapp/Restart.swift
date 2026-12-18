import Foundation
import AppKit
import Darwin

enum Failure: Error { case invalid }
func require(_ yes: Bool) throws { if !yes {throw Failure.invalid} }
let fm=FileManager.default
let args=CommandLine.arguments
func identity(_ x: URL) throws -> String {
    var s=stat()
    try require(lstat(x.path,&s)==0 && s.st_mode & S_IFMT==S_IFDIR)
    return "\(s.st_dev):\(s.st_ino)"
}
func check(_ x: URL,_ digest:String) throws {
    let proc=Process(), pipe=Pipe()
    proc.executableURL=URL(fileURLWithPath:"/usr/bin/codesign")
    proc.arguments=["-d","--verbose=4",x.path]
    proc.standardError=pipe
    try proc.run()
    let info=String(decoding:pipe.fileHandleForReading.readDataToEndOfFile(),as:UTF8.self)
    proc.waitUntilExit()
    try require(proc.terminationStatus==0 && info.components(separatedBy:"\n").contains("CandidateCDHashFull sha256="+digest))
    let test=Process()
    test.executableURL=URL(fileURLWithPath:"/usr/bin/codesign")
    test.arguments=["--verify","--strict","--deep",x.path]
    test.standardError=FileHandle.nullDevice
    try test.run();test.waitUntilExit()
    try require(test.terminationStatus==0)
}
func exchange(_ a:URL,_ b:URL) throws {
    try require(renamex_np(a.path,b.path,UInt32(RENAME_SWAP))==0)
}
func running(_ location:URL) -> Bool {
    NSRunningApplication.runningApplications(withBundleIdentifier:"com.deepseek.harness").contains {
        $0.bundleURL?.standardizedFileURL.path==location.path && !$0.isTerminated
    }
}
func start(_ app:URL, _ stage:String? = nil) throws -> Process {
    let p=Process()
    p.executableURL=app.appendingPathComponent("Contents/MacOS/DeepSeek Harness")
    var env=ProcessInfo.processInfo.environment
    env["DSH_INTEL_ACK"]=stage
    p.environment=env
    p.currentDirectoryURL=app.deletingLastPathComponent()
    p.standardInput=FileHandle.nullDevice
    p.standardOutput=FileHandle.nullDevice
    p.standardError=FileHandle.nullDevice
    try p.run()
    return p
}
func perform() throws {
    try require(args.count==6)
    let pid=getppid()
    try require(pid>1 && String(pid)==args[1])
    let bundle=URL(fileURLWithPath:args[0]).resolvingSymlinksInPath().deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
    try require(bundle.lastPathComponent=="DeepSeek Harness.app" && Bundle(url:bundle)?.bundleIdentifier=="com.deepseek.harness")
    try require(args[2].range(of:"^\\.dsh-intel-[A-Za-z0-9]{6}$",options:.regularExpression) != nil)
    let stage=bundle.deletingLastPathComponent().appendingPathComponent(args[2])
    let candidate=stage.appendingPathComponent(bundle.lastPathComponent)
    let old=args[3],new=args[4],digest=args[5]
    func validate() throws {
        try require(try identity(bundle)==old)
        try require(try identity(candidate)==new)
        try require(old != new && stage.resolvingSymlinksInPath().path==stage.path)
        let meta=try fm.attributesOfItem(atPath:stage.path)
        try require((meta[.ownerAccountID] as? NSNumber)?.uint32Value==getuid() && (meta[.posixPermissions] as? NSNumber)?.intValue==0o700)
    }
    try validate()
    FileHandle.standardOutput.write(Data("ready\n".utf8))
    try require(readLine()=="install")
    for _ in 0..<600 {
        if kill(pid,0) != 0 && errno==ESRCH {break}
        usleep(100000)
    }
    try require(kill(pid,0) != 0 && errno==ESRCH)
    for _ in 0..<50 {if !running(bundle) { break }; usleep(100000)}
    try require(!running(bundle))
    var swapped=false
    do {
        try validate()
        try check(candidate,digest)
        try validate()
        try require(!running(bundle))
        try exchange(bundle,candidate)
        swapped=true
        try require(try identity(bundle)==new && identity(candidate)==old)
        let launched=try start(bundle,stage.lastPathComponent)
        let ack=stage.appendingPathComponent("ready")
        for _ in 0..<1200 {
            if !launched.isRunning {throw Failure.invalid}
            if let data=try? String(contentsOf:ack,encoding:.utf8),data==String(launched.processIdentifier) {
                try? "started".write(to:stage.appendingPathComponent("result"),atomically:true,encoding:.utf8)
                return
            }
            usleep(100000)
        }
        // A live process might already have user work. Never terminate or swap it.
        try? "startup-unconfirmed".write(to:stage.appendingPathComponent("result"),atomically:true,encoding:.utf8)
    }catch{
        if running(bundle) {throw error}
        if swapped {
            try require(try identity(bundle)==new && identity(candidate)==old)
            try exchange(bundle,candidate)
        }
        try require(try identity(bundle)==old)
        try? "restored".write(to:stage.appendingPathComponent("result"),atomically:true,encoding:.utf8)
        _=try start(bundle)
    }
}
do { try perform() } catch {exit(1)}
