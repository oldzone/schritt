import AVFoundation
import UIKit
import WebKit

/// Oyunla (JavaScript) telefon arasındaki köprü.
/// Oyundan gelen: {t:"loc"|"steps"|"hap"|"say"|"hush"|"save"|"open"|"share", ...}
/// Oyuna giden: window.__native({t:"loc"|"head"|"tilt"|"step"|"locfail"|"pause", ...})
@MainActor
final class GameBridge: NSObject, WKScriptMessageHandler {
    static let shared = GameBridge()

    weak var web: WKWebView?
    private let place = PlaceFeed()
    private let motion = MotionFeed()
    private let voice = Voice()
    private let store = UserDefaults.standard
    private let light = UIImpactFeedbackGenerator(style: .light)
    private let medium = UIImpactFeedbackGenerator(style: .medium)
    private let heavy = UIImpactFeedbackGenerator(style: .heavy)
    private let tick = UISelectionFeedbackGenerator()
    private let notice = UINotificationFeedbackGenerator()
    private var located = false
    private var active = true

    private override init() {
        super.init()
        place.emit = { [weak self] in self?.send($0) }
        motion.emit = { [weak self] in self?.send($0) }
        place.onHeadingAccuracy = { [motion] in motion.accuracy = $0 }
        place.onReady = { [motion] in motion.start(trueNorth: true) } // gerçek kuzey için önce konum izni gerekir
        // Telefon ısınınca ya da Düşük Güç Modu açılınca oyun kendini hafifletir.
        for name in [ProcessInfo.thermalStateDidChangeNotification, Notification.Name.NSProcessInfoPowerStateDidChange] {
            NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
                self?.send(["t": "heat", "s": GameBridge.heat()])
            }
        }
    }

    /// 0 serin, 1 ılık, 2 sıcak, 3 çok sıcak
    nonisolated static func heat() -> Int {
        let info = ProcessInfo.processInfo
        let state: Int
        switch info.thermalState {
        case .nominal: state = 0
        case .fair: state = 1
        case .serious: state = 2
        case .critical: state = 3
        @unknown default: state = 0
        }
        return info.isLowPowerModeEnabled ? max(state, 2) : state
    }

    // MARK: Oyuna mesaj

    nonisolated func send(_ message: [String: Any]) {
        guard JSONSerialization.isValidJSONObject(message),
              let data = try? JSONSerialization.data(withJSONObject: message),
              let json = String(data: data, encoding: .utf8) else { return }
        DispatchQueue.main.async { [weak self] in
            self?.web?.evaluateJavaScript("window.__native&&window.__native(\(json))", completionHandler: nil)
        }
    }

    func pause() {
        guard active else { return }
        active = false
        send(["t": "pause"])
        place.stop()
        motion.stop()
    }

    func resume() {
        guard !active else { return }
        active = true
        if located { place.start() }
        if motion.countSteps { motion.start(trueNorth: false) }
    }

    // MARK: Kayıtlar (pasaport, ayarlar, otel)

    private var saved: [String: String] {
        get { store.dictionary(forKey: "gezi") as? [String: String] ?? [:] }
        set { store.set(newValue, forKey: "gezi") }
    }

    /// Sayfa açılmadan önce çalışır: kayıtları verir, gerekiyorsa görüntüyü hafifletir.
    func startScript() -> String {
        let data = (try? JSONSerialization.data(withJSONObject: saved)) ?? Data("{}".utf8)
        let json = String(data: data, encoding: .utf8) ?? "{}"
        #if DEBUG
        let debug = "window.__debug=1;" // oyundaki hatalar Xcode konsoluna düşer
        #else
        let debug = ""
        #endif
        return debug + "window.__heat=\(GameBridge.heat());window.__saved=\(json);if(window.__saved['it-q-low']){try{localStorage.setItem('it-q3','low')}catch(e){}}"
    }

    func fallBackToLowQuality() {
        saved["it-q-low"] = "1"
        web?.configuration.userContentController.removeAllUserScripts()
        web?.configuration.userContentController.addUserScript(
            WKUserScript(source: startScript(), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        saved["it-q-low"] = nil // yalnızca bir kez
    }

    // MARK: Oyundan mesaj

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let m = message.body as? [String: Any], let kind = m["t"] as? String else { return }
        switch kind {
        case "loc":
            located = m["on"] as? Bool ?? false
            if located { place.start() } else { place.stop(); motion.stop() }
        case "steps":
            motion.countSteps = m["on"] as? Bool ?? false
            if motion.countSteps { motion.start(trueNorth: false) } // zaten çalışıyorsa bir şey değişmez
        case "hap":
            buzz(m["k"] as? String ?? "light")
        case "say":
            if let text = m["text"] as? String { voice.say(text, now: m["urgent"] as? Bool ?? false) }
        case "hush":
            voice.stop()
        case "save":
            if let key = m["k"] as? String, let value = m["v"] as? String { saved[key] = value }
        case "open":
            if let text = m["u"] as? String, let url = URL(string: text), url.scheme == "https" { UIApplication.shared.open(url) }
        case "share":
            if let text = m["data"] as? String, let data = Data(base64Encoded: text), let image = UIImage(data: data) { share(image) }
        #if DEBUG
        case "log":
            print("oyun:", m["m"] as? String ?? "")
        #endif
        default:
            break
        }
    }

    private func buzz(_ kind: String) {
        switch kind {
        case "tick": tick.selectionChanged()
        case "medium": medium.impactOccurred()
        case "heavy": heavy.impactOccurred()
        case "success": notice.notificationOccurred(.success)
        case "warn": notice.notificationOccurred(.warning)
        case "left": taps(2)   // sola dön: iki vuruş
        case "right": taps(3)  // sağa dön: üç vuruş
        default: light.impactOccurred()
        }
    }

    private func taps(_ count: Int) {
        Task { @MainActor in
            for _ in 0..<count {
                medium.impactOccurred()
                try? await Task.sleep(nanoseconds: 140_000_000)
            }
        }
    }

    private func share(_ image: UIImage) {
        guard let scene = UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }).first,
              let root = scene.keyWindow?.rootViewController else { return }
        let sheet = UIActivityViewController(activityItems: [image], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = root.view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: root.view.bounds.midX, y: root.view.bounds.midY, width: 1, height: 1)
        var top = root
        while let next = top.presentedViewController { top = next }
        top.present(sheet, animated: true)
    }
}

/// Türkçe sesli yol tarifi. Kulaklıkta müzik çalıyorsa kesmez, üstüne konuşur.
final class Voice {
    private let speaker = AVSpeechSynthesizer()
    private lazy var turkish: AVSpeechSynthesisVoice? = {
        let all = AVSpeechSynthesisVoice.speechVoices().filter { $0.language.hasPrefix("tr") }
        return all.max { $0.quality.rawValue < $1.quality.rawValue } ?? AVSpeechSynthesisVoice(language: "tr-TR")
    }()

    init() {
        DispatchQueue.global(qos: .userInitiated).async { // ana ekranı bekletmesin
            let session = AVAudioSession.sharedInstance()
            try? session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
            try? session.setActive(true)
        }
    }

    func say(_ text: String, now: Bool) {
        if now { speaker.stopSpeaking(at: .immediate) }
        let line = AVSpeechUtterance(string: text)
        line.voice = turkish
        line.rate = AVSpeechUtteranceDefaultSpeechRate * 1.03
        speaker.speak(line)
    }

    func stop() { speaker.stopSpeaking(at: .immediate) }
}
