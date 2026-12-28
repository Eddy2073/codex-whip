import AppKit
import WebKit
import UniformTypeIdentifiers

// Strict interchange format. Only validated PCM and known dialogue IDs reach the web view.
private struct ChinesePack: Codable {
    let format: String
    let clips: [String:String]
    private static let limit = 14 * 1024 * 1024
    private static let keys = Set((0...21).map { "zh" + String($0) })
    enum Problem: Error { case size, format }

    static func read(_ url: URL) throws -> ChinesePack {
        guard url.isFileURL, url.pathExtension.lowercased() == "json" else { throw Problem.format }
        let props = try url.resourceValues(forKeys:[.isRegularFileKey, .fileSizeKey])
        guard props.isRegularFile == true, let size = props.fileSize else { throw Problem.format }
        guard size <= limit else { throw Problem.size }
        let file = try FileHandle(forReadingFrom:url)
        defer { try? file.close() }
        guard let data = try file.read(upToCount:limit + 1), data.count == size,
              data.count <= limit else { throw Problem.size }
        guard let pack = try? JSONDecoder().decode(ChinesePack.self, from:data),
              pack.format == "codex-zh-1", !pack.clips.isEmpty, pack.clips.count <= keys.count else {
            throw Problem.format
        }
        for (key,value) in pack.clips {
            guard keys.contains(key), value.utf8.count <= ((44 + 256_000 + 2) / 3) * 4,
                  let wav = Data(base64Encoded:value), wav.base64EncodedString() == value,
                  validWave(wav) else { throw Problem.format }
        }
        return pack
    }

    private static func validWave(_ wav: Data) -> Bool {
        let payload = wav.count - 44
        guard (3_840...256_000).contains(payload), payload.isMultiple(of:2) else { return false }
        let h = Array(wav.prefix(44))
        func u16(_ offset:Int) -> Int { Int(h[offset]) | (Int(h[offset+1]) << 8) }
        func u32(_ offset:Int) -> Int { u16(offset) | (u16(offset+2) << 16) }
        return h[0..<4].elementsEqual("RIFF".utf8) && u32(4) == wav.count - 8 &&
            h[8..<16].elementsEqual("WAVEfmt ".utf8) && u32(16) == 16 &&
            u16(20) == 1 && u16(22) == 1 && u32(24) == 32_000 && u32(28) == 64_000 &&
            u16(32) == 2 && u16(34) == 16 && h[36..<40].elementsEqual("data".utf8) &&
            u32(40) == payload
    }

    func save(to url:URL) throws {
        let encoder=JSONEncoder()
        encoder.outputFormatting = [.withoutEscapingSlashes]
        let data=try encoder.encode(self)
        guard data.count <= Self.limit else { throw Problem.size }
        try FileManager.default.createDirectory(at:url.deletingLastPathComponent(),
                                               withIntermediateDirectories:true,
                                               attributes:[.posixPermissions:0o700])
        try data.write(to:url, options:.atomic)
    }
}

final class FirstClickWebView: WKWebView {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}

// The panel receives only its own mouse events. It never becomes the key window.
final class CompanionWindow: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
    var avoids = [NSRect]()
    var skinPanel = false
    var menuAction: ((NSEvent) -> Void)?
    var onMoved: (() -> Void)?
    var hover: ((Bool) -> Void)?
    override func sendEvent(_ event: NSEvent) {
        if event.type == .rightMouseDown || (event.type == .leftMouseDown && event.modifierFlags.contains(.control)) {
            menuAction?(event)
            return
        }
        if event.type == .leftMouseDown {
            let p = NSPoint(x: event.locationInWindow.x, y: frame.height - event.locationInWindow.y)
            if !skinPanel && p.y < 35 && !avoids.contains(where: { $0.contains(p) }) {
                performDrag(with: event)
                onMoved?()
                return
            }
        }
        super.sendEvent(event)
    }
    override func mouseEntered(with event: NSEvent) { hover?(true) }
    override func mouseExited(with event: NSEvent) { hover?(false) }
}

final class Companion: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    private var win: CompanionWindow!
    private var view: FirstClickWebView!
    private var showing = false
    private var sizes: [CGFloat] = [285,370,490]
    private let smoke = CommandLine.arguments.contains("--self-check")
    private let skinCodes = ["A","B","C","D","E","F"]
    private let zhNames = ["白瓷","星环","黑曜","终端","竞速","声波"]
    private let enNames = ["Porcelain","Orbit","Onyx","Terminal","Racer","Pulse"]
    private var skin = "D"
    private var muted = false
    private var speechEnabled = true
    private var english = false
    private var chineseClips: [String:String] = [:]
    private var choosingPack = false
    private var packURL: URL {
        FileManager.default.urls(for:.applicationSupportDirectory, in:.userDomainMask)[0]
            .appendingPathComponent("local.codexdesk.whiptoy", isDirectory:true)
            .appendingPathComponent("ChineseDialogue.json")
    }
    private var appTitle: String { english ? "Whip Codex" : "鞭策 Codex" }
    private let prefs = UserDefaults.standard

    private func contentSize(_ width: CGFloat) -> NSSize {
        NSSize(width: width, height: (width * 545 / 900).rounded() + 24)
    }
    private func constrain(_ p: NSPoint, size: NSSize, visible frame: NSRect) -> NSPoint {
        NSPoint(x: max(frame.minX, min(p.x, frame.maxX-size.width)),
                y: max(frame.minY, min(p.y, frame.maxY-size.height)))
    }
    func applicationDidFinishLaunching(_ notification: Notification) {
        guard let url = Bundle.main.url(forResource:"stage", withExtension:"html"),
              let screen = NSScreen.main else {
            NSApp.terminate(nil); return
        }
        let width = CGFloat(prefs.double(forKey:"width"))
        let size = contentSize(!smoke && sizes.contains(width) ? width : sizes[1])
        let area = screen.visibleFrame
        var origin = NSPoint(x:area.maxX-size.width-24,y:area.minY+22)
        if !smoke, let pos = prefs.string(forKey:"origin") {
            let p = NSPointFromString(pos)
            if let target = NSScreen.screens.first(where:{ $0.frame.contains(p) }) {
                origin = constrain(p, size:size, visible:target.visibleFrame)
            }
        }
        win = CompanionWindow(contentRect:NSRect(origin:origin,size:size),styleMask:[.borderless,.nonactivatingPanel],backing:.buffered,defer:false)
        english = !smoke && prefs.string(forKey:"language") == "en"
        win.title = appTitle
        win.level = .floating
        win.hidesOnDeactivate = false
        win.collectionBehavior = [.canJoinAllSpaces,.fullScreenAuxiliary,.ignoresCycle]
        win.isOpaque = false
        win.hasShadow = false
        win.backgroundColor = .clear
        win.isReleasedWhenClosed = false
        win.acceptsMouseMovedEvents = true
        win.isMovableByWindowBackground = false
        win.animationBehavior = .none
        win.menuAction = { [weak self] event in self?.popup(event) }
        win.onMoved = { [weak self] in self?.savePosition() }
        win.hover = { [weak self] visible in
            guard let self, self.showing else { return }
            self.view.evaluateJavaScript("document.getElementById('bar').classList.toggle('hovered',"+(visible ? "true" : "false")+")")
        }
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(self,name:"companion")
        if !smoke, let code = prefs.string(forKey:"skinID"), skinCodes.contains(code) {
            skin = code
        }
        let skinScript = "window.petSkin='" + skin + "'"
        config.userContentController.addUserScript(WKUserScript(source:skinScript,injectionTime:.atDocumentStart,forMainFrameOnly:true))
        if english {
            config.userContentController.addUserScript(WKUserScript(source:"window.petLanguage='en'",injectionTime:.atDocumentStart,forMainFrameOnly:true))
        }
        if !smoke && prefs.bool(forKey:"muted") {
            config.userContentController.addUserScript(WKUserScript(source:"window.petMuted=true",injectionTime:.atDocumentStart,forMainFrameOnly:true))
        }
        speechEnabled = smoke || (prefs.object(forKey:"speech") as? Bool ?? true)
        if !smoke, FileManager.default.fileExists(atPath:packURL.path) {
            do { chineseClips = try ChinesePack.read(packURL).clips }
            catch { print("Ignoring an invalid local Chinese dialogue pack.") }
        }
        if !speechEnabled {
            config.userContentController.addUserScript(WKUserScript(source:"window.petSpeech=false",injectionTime:.atDocumentStart,forMainFrameOnly:true))
        }
        view = FirstClickWebView(frame:NSRect(origin:.zero, size:size),configuration:config)
        view.navigationDelegate = self
        view.autoresizingMask = [.width,.height]
        view.setValue(false, forKey:"drawsBackground")
        view.underPageBackgroundColor = .clear
        view.allowsMagnification = false
        win.contentView = view
        view.addTrackingArea(NSTrackingArea(rect:.zero,options:[.mouseEnteredAndExited,.inVisibleRect,.activeAlways],owner:win,userInfo:nil))
        if smoke {
            win.alphaValue = 0.001
            win.ignoresMouseEvents = true
            DispatchQueue.main.asyncAfter(deadline:.now()+10) { print("TIMEOUT"); NSApp.terminate(nil) }
        }
        win.orderFrontRegardless()
        view.loadFileURL(url, allowingReadAccessTo:url)
        if !smoke {
            NotificationCenter.default.addObserver(self,selector:#selector(locate),name:NSApplication.didChangeScreenParametersNotification,object:nil)
        }
    }
    private func savePosition() {
        if !smoke {
            prefs.set(NSStringFromPoint(win.frame.origin),forKey:"origin")
            prefs.set(Double(win.frame.width), forKey:"width")
        }
    }
    @objc func locate(){
        guard let screen = win.screen ?? NSScreen.main else { return }
        win.setFrameOrigin(constrain(win.frame.origin,size:win.frame.size,visible:screen.visibleFrame))
        savePosition()
    }
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if let w = win,let screen = NSScreen.main {
            w.setFrameOrigin(NSPoint(x:screen.visibleFrame.maxX-w.frame.width-24,y:screen.visibleFrame.minY+22))
            w.orderFrontRegardless()
            savePosition()
        }
        return true
    }
    func userContentController(_ controller:WKUserContentController, didReceive message:WKScriptMessage) {
        guard message.frameInfo.isMainFrame else { return }
        if let text = message.body as? String, text == "quit" { NSApp.terminate(nil);return }
        if let text = message.body as? String, text == "importZh" {
            DispatchQueue.main.async { [weak self] in self?.importChinese() }
            return
        }
        if let obj = message.body as? [String:String], let code=obj["skin"], skinCodes.contains(code) {
            skin = code
            if !smoke { prefs.set(code,forKey:"skinID") }
            return
        }
        if let boxes = message.body as? [[Double]] {
            win.avoids = boxes.filter{ $0.count==4 }.map{ NSRect(x:$0[0],y:$0[1],width:$0[2],height:$0[3]).insetBy(dx:-1,dy:-1) }
        } else if let obj = message.body as? [String:String],let lang = obj["language"],["en","zh"].contains(lang) {
            english = lang == "en"
            win.title = appTitle
            if !smoke { prefs.set(lang,forKey:"language") }
        } else if let obj = message.body as? [String:Bool] {
            if let open = obj["wardrobe"] { win.skinPanel = open }
            if let state = obj["muted"] {
                muted = state
                if !smoke { prefs.set(state,forKey:"muted") }
            }
            if let state = obj["speech"] {
                speechEnabled = state
                if !smoke { prefs.set(state,forKey:"speech") }
            }
        }
    }
    private func skinMenu()->NSMenu {
        let menu=NSMenu(title:english ? "Skins" : "换皮肤")
        let names=english ? enNames : zhNames
        for (i,code) in skinCodes.enumerated() {
            let item=menu.addItem(withTitle:code+"   "+names[i],action:#selector(switchSkin(_:)),keyEquivalent:"")
            item.target=self
            item.representedObject=code
            if code==skin { item.state = .on }
            if let url=Bundle.main.url(forResource:"skin-"+code,withExtension:"png"),let preview=NSImage(contentsOf:url){
                preview.size=NSSize(width:30,height:30)
                item.image=preview
            }
        }
        return menu
    }
    @objc private func switchSkin(_ sender:NSMenuItem) {
        guard let code=sender.representedObject as? String,skinCodes.contains(code) else { return }
        view.evaluateJavaScript("window.choosePetSkin('"+code+"')")
    }
    private func makeMenu()->NSMenu {
        let menu=NSMenu(title:appTitle)
        func add(_ title:String,_ action:Selector)->NSMenuItem {
            let item=menu.addItem(withTitle:title,action:action,keyEquivalent:"")
            item.target=self
            return item
        }
        _=add(english ? "Whip!" : "抽一下",#selector(hit))
        let swap=menu.addItem(withTitle:english ? "Skins" : "换皮肤", action:nil,keyEquivalent:"")
        swap.submenu=skinMenu()
        let soundName=english ? (muted ? "Turn sound on" : "Mute sound") : (muted ? "开启音效":"关闭音效")
        _=add(soundName,#selector(sound))
        if english || !chineseClips.isEmpty {
            let voiceName = english ? (speechEnabled ? "Turn dialogue off" : "Turn dialogue on")
                                    : (speechEnabled ? "关闭语音" : "开启语音")
            _=add(voiceName,#selector(toggleSpeech))
        }
        _=add(english ? "Reset count" : "计数清零",#selector(reset))
        menu.addItem(.separator())
        _=add(english ? "切换到中文" : "Switch to English",#selector(toggleLanguage))
        _=add(english ? "Import Chinese dialogue…" : "导入中文配音…",#selector(importChinese))
        if !chineseClips.isEmpty {
            _=add(english ? "Clear Chinese dialogue…" : "清除中文配音…",#selector(clearChinese))
        }
        menu.addItem(.separator())
        let labels = english ? ["Small","Medium","Large"] : ["小号","中号","大号"]
        for (i,label) in labels.enumerated(){
            let item=add(label,#selector(resize(_:)))
            item.tag=i
            if abs(win.frame.width-sizes[i])<1 {item.state = .on}
        }
        menu.addItem(.separator())
        _=add(english ? "Quit Whip Codex" : "退出「鞭策 Codex」",#selector(quit))
        return menu
    }
    private func popup(_ event:NSEvent) {
        NSMenu.popUpContextMenu(makeMenu(),with:event,for:view)
    }
    private func dialogueAlert(_ title:String,_ detail:String) {
        guard !smoke else { return }
        let alert=NSAlert()
        alert.messageText=title
        alert.informativeText=detail
        alert.addButton(withTitle:english ? "OK" : "好")
        alert.runModal()
    }
    private func applyChinese() {
        guard !smoke, showing else { return }
        view.callAsyncJavaScript("await window.applyChineseClips(clips); return true;",
                                 arguments:["clips":chineseClips],in:nil,in:.page) { [weak self] result in
            guard let self, case .failure = result else { return }
            self.dialogueAlert(self.english ? "Couldn’t update dialogue" : "暂时无法更新配音",
                               self.english ? "Reopen the app to reload the saved setting." : "请重新打开小窗以加载已保存的设置。")
        }
    }
    @objc private func importChinese() {
        guard !smoke, !choosingPack else { return }
        choosingPack=true
        defer { choosingPack=false }
        NSApp.activate(ignoringOtherApps:true)
        let panel=NSOpenPanel()
        panel.allowedContentTypes=[.json]
        panel.canChooseDirectories=false
        panel.allowsMultipleSelection=false
        panel.prompt=english ? "Import" : "导入"
        panel.title=english ? "Import Chinese dialogue" : "导入中文配音"
        panel.message=english ? "Choose a codex-zh-1 JSON file. This replaces the Chinese dialogue saved in this app."
                              : "请选择 codex-zh-1 格式的 JSON 文件。导入后会替换小窗内保存的中文配音。"
        guard panel.runModal() == .OK, let source=panel.url else { return }
        do {
            let pack=try ChinesePack.read(source)
            try pack.save(to:packURL)
            chineseClips=pack.clips
            applyChinese()
            let count=chineseClips.count
            dialogueAlert(english ? "Chinese dialogue imported" : "中文配音已导入",
                          english ? "Loaded \(count) of 22 lines. Select 中 to hear them." : "已载入 \(count) / 22 句。选择「中」即可使用。")
        } catch {
            let message:String
            switch error {
            case ChinesePack.Problem.size:
                message=english ? "Choose a JSON file of up to 14 MB." : "请选择不超过 14 MB 的 JSON 文件。"
            case ChinesePack.Problem.format:
                message=english ? "Use a codex-zh-1 JSON file containing 32 kHz mono PCM16 WAV clips, 0.06–4 seconds each."
                                : "请使用 codex-zh-1 格式的 JSON 文件，每段为 0.06 至 4 秒的 32 kHz 单声道 PCM16 WAV。"
            default:
                message=error.localizedDescription
            }
            dialogueAlert(english ? "Couldn’t import dialogue" : "导入配音失败",message)
        }
    }
    @objc private func clearChinese() {
        guard !smoke, !chineseClips.isEmpty, !choosingPack else { return }
        NSApp.activate(ignoringOtherApps:true)
        let alert=NSAlert()
        alert.messageText=english ? "Clear Chinese dialogue?" : "清除中文配音？"
        alert.informativeText=english ? "Only the app’s saved copy will be cleared. Your original files will stay in place."
                                      : "只清除小窗内保存的配音副本，原始文件会保留。"
        alert.addButton(withTitle:english ? "Cancel" : "取消")
        alert.addButton(withTitle:english ? "Clear" : "清除").hasDestructiveAction=true
        guard alert.runModal() == .alertSecondButtonReturn else { return }
        do {
            // Never recurse into a folder or operate on the user's import URL.
            if unlink(packURL.path) != 0 && errno != ENOENT {
                throw POSIXError(POSIXErrorCode(rawValue:errno) ?? .EIO)
            }
            chineseClips.removeAll()
            applyChinese()
        } catch {
            dialogueAlert(english ? "Couldn’t clear dialogue" : "清除配音失败",error.localizedDescription)
        }
    }
    @objc func toggleLanguage(){
        let target=english ? "zh" : "en"
        view.evaluateJavaScript("document.getElementById('"+target+"').click()")
    }
    @objc func hit(){view.evaluateJavaScript("document.getElementById('act').click()")}
    @objc func sound(){view.evaluateJavaScript("document.getElementById('sound').click()")}
    @objc func toggleSpeech(){view.evaluateJavaScript("document.getElementById('speech').click()")}
    @objc func reset(){view.evaluateJavaScript("document.getElementById('reset').click()")}
    @objc func quit(){NSApp.terminate(nil)}
    @objc func resize(_ sender:NSMenuItem){
        guard let screen = win.screen ?? NSScreen.main else {return}
        let size=contentSize(sizes[sender.tag])
        let point=NSPoint(x:win.frame.midX-size.width/2,y:win.frame.minY)
        let origin=constrain(point,size:size,visible:screen.visibleFrame)
        win.setFrame(NSRect(origin:origin,size:size),display:true)
        savePosition()
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        showing=true
        win.skinPanel=false
        if smoke { checkSkins() } else {
            view.evaluateJavaScript("if(document.documentElement.dataset.skin!=='"+skin+"') window.choosePetSkin('"+skin+"')")
            applyChinese()
        }
    }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView){webView.reload()}
    // The self-check exercises both directions of the bridge without writing user preferences.
    private func checkSkins() {
        view.evaluateJavaScript("""
        (() => {
          if (document.documentElement.dataset.skin !== 'D') return false;
          document.getElementById('skins').click();
          if (!document.getElementById('skinPicker').open) return false;
          document.querySelector('[data-choice=B]').click();
          return document.documentElement.dataset.skin==='B' && !document.getElementById('skinPicker').open;
        })()
        """){ value,_ in
            guard value as? Bool == true else {print("FAIL skin picker"); NSApp.terminate(nil);return}
            DispatchQueue.main.asyncAfter(deadline:.now()+0.16){
                let menu=self.skinMenu()
                guard self.skin=="B", !self.win.skinPanel,menu.items.count==6,menu.items[1].state == .on,menu.items.allSatisfy({$0.image != nil}) else {
                    print("FAIL native skin list");NSApp.terminate(nil);return
                }
                self.switchSkin(menu.items[3])
                self.view.evaluateJavaScript("document.documentElement.dataset.skin"){ code,_ in
                    guard code as? String == "D" else {print("FAIL menu switch");NSApp.terminate(nil);return}
                    print("Skin picker D -> B -> D passed with six menu thumbnails")
                    self.check()
                }
            }
        }
    }
    private func check() {
        // A transparent, silent check inside our own web view.
        view.evaluateJavaScript("""
        window.records=[];
        let oldStart=AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start=function(...args){
         records.push({duration:this.buffer.duration,lang:document.documentElement.lang,
             at:performance.now(),scheduled:args[0]||0});
         window.soundTest=this.context;
         this.disconnect();
         oldStart.apply(this,args);
        };
        true;
        """) { _,e in
            if let e { print("FAIL: script",e); NSApp.terminate(nil); return }
            self.toggleLanguage()
            self.view.evaluateJavaScript("document.documentElement.lang"){ lang,_ in
                guard lang as? String == "en" else { print("FAIL: English switch"); NSApp.terminate(nil); return }
                let p=NSPoint(x:160,y:110)
                for kind in [NSEvent.EventType.leftMouseDown,.leftMouseUp] {
                    if let ev=NSEvent.mouseEvent(with:kind, location:p, modifierFlags:[],timestamp:ProcessInfo.processInfo.systemUptime,windowNumber:self.win.windowNumber,context:nil,eventNumber:1,clickCount:1,pressure:1) {
                        self.win.sendEvent(ev)
                    }
                }
                DispatchQueue.main.asyncAfter(deadline:.now()+1.40){ self.verifyCheck() }
            }
        }
    }
    private func verifyCheck() {
        self.view.evaluateJavaScript("""
        ({mode: document.documentElement.className,lang:document.documentElement.lang,
          hits:document.getElementById('counter').textContent, sounds:window.records, playback:window.soundTest?.state, played:window.soundTest?.currentTime,
          voiceFired:window.records.length===3 && window.records.every(r=>r.lang==='en' && r.duration>0)
            && (window.records[2].at-window.records[0].at>200 || window.records[2].scheduled-window.records[0].scheduled>0.20),
          message:document.getElementById('dialog').textContent,
          toyReady: document.querySelectorAll('#scene [data-skin]').length===6 && document.documentElement.dataset.skin==='D' && document.querySelector('[data-skin=D] [data-j=head]').hasAttribute('transform'),
          sceneWidth:document.getElementById('scene').getBoundingClientRect().width,
          bg:getComputedStyle(document.body).backgroundColor})
        """){ val,err in
            let info = val as? [String:Any]
            let ok = self.skin=="D" && self.english && self.speechEnabled && info?["lang"] as? String == "en" &&
                info?["hits"] as? String == "1" && info?["voiceFired"] as? Bool == true &&
                info?["playback"] as? String == "running" && info?["toyReady"] as? Bool == true
            print(ok ? "PASS" : "FAIL","Check:",val ?? "nil","controls:", self.win.avoids.count,err as Any)
            print("Menu",self.makeMenu().items.map{$0.title})
            self.view.takeSnapshot(with:nil){ image,err in
                if let tiff = image?.tiffRepresentation,
                   let data = NSBitmapImageRep(data:tiff)?.representation(using:.png,properties:[:]) {
                    let url=URL(fileURLWithPath:FileManager.default.currentDirectoryPath).appendingPathComponent("test/mac-pet.png")
                    try? data.write(to:url)
                    print("Preview",data.count)
                } else { print("Preview unavailable",err as Any) }
                NSApp.terminate(nil)
            }
        }
    }
}

let app = NSApplication.shared
let delegate = Companion()
app.setActivationPolicy(.accessory)
app.delegate = delegate
app.run()
