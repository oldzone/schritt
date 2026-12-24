import SwiftUI
import WebKit

struct GameView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(WebFiles(), forURLScheme: WebFiles.scheme)
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = .default()
        config.userContentController.addUserScript(
            WKUserScript(source: GameBridge.shared.startScript(), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.userContentController.add(WeakHandler(GameBridge.shared), name: "gezi")

        let web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 0.09, green: 0.075, blue: 0.063, alpha: 1)
        web.scrollView.backgroundColor = web.backgroundColor
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsBackForwardNavigationGestures = false
        web.allowsLinkPreview = false
        web.navigationDelegate = context.coordinator
        #if DEBUG
        web.isInspectable = true // Mac'te Safari > Geliştir menüsünden bakılabilir
        #endif
        GameBridge.shared.web = web
        web.load(URLRequest(url: WebFiles.start))
        return web
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    func makeCoordinator() -> Coordinator { Coordinator() }

    @MainActor
    final class Coordinator: NSObject, WKNavigationDelegate {
        /// Oyunun kendi dosyaları içeride açılır, dış bağlantılar Safari'ye ya da Haritalar'a gider.
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
            guard let url = action.request.url, url.scheme != WebFiles.scheme, url.scheme != "about" else { return .allow }
            if url.scheme == "https" || url.scheme == "http" { await UIApplication.shared.open(url) }
            return .cancel
        }

        /// Bellek dolup sayfa kapanırsa oyunu "Akıcı" görüntüyle yeniden aç.
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            GameBridge.shared.fallBackToLowQuality()
            webView.load(URLRequest(url: WebFiles.start))
        }
    }
}

/// `WKUserContentController` mesaj alıcısını güçlü tutar; döngü olmasın diye araya zayıf bir halka.
@MainActor
final class WeakHandler: NSObject, WKScriptMessageHandler {
    private weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(controller, didReceive: message)
    }
}

/// Uygulamanın içindeki `Web` klasörünü `gezi://app/...` adresinden sunar. İnternet gerekmez.
final class WebFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "gezi"
    static let start = URL(string: "gezi://app/index.html")!

    private let root = Bundle.main.bundleURL.appendingPathComponent("Web", isDirectory: true).standardizedFileURL
    private let types = [
        "html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8",
        "json": "application/json; charset=utf-8", "webp": "image/webp", "png": "image/png", "jpg": "image/jpeg",
        "svg": "image/svg+xml", "woff2": "font/woff2",
    ]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else {
            task.didFailWithError(URLError(.badURL))
            return
        }
        let path = url.path.isEmpty || url.path == "/" ? "/index.html" : url.path
        let file = root.appendingPathComponent(path).standardizedFileURL
        guard file.path.hasPrefix(root.path), let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            answer(task, url: url, status: 404, type: "text/plain", data: Data())
            return
        }
        answer(task, url: url, status: 200, type: types[file.pathExtension.lowercased()] ?? "application/octet-stream", data: data)
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}

    private func answer(_ task: WKURLSchemeTask, url: URL, status: Int, type: String, data: Data) {
        let headers = ["Content-Type": type, "Content-Length": String(data.count),
                       "Cache-Control": "no-cache", "Access-Control-Allow-Origin": "*"]
        guard let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers) else {
            task.didFailWithError(URLError(.badServerResponse))
            return
        }
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }
}
