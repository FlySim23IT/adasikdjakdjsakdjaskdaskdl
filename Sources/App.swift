import SwiftUI
import WebKit

@main
struct iPadSimApp: App {
    var body: some Scene {
        WindowGroup {
            WebView()
                .ignoresSafeArea()
                .background(Color.black)
                .statusBarHidden(true)
                .persistentSystemOverlays(.hidden)
        }
    }
}

struct WebView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        // Segna la modalita' iPad vero e mostra a schermo eventuali errori JavaScript
        let js = """
        (function(){
          var d=document.documentElement; if(d) d.classList.add('real');
          window.addEventListener('error',function(e){
            var b=document.body||document.documentElement;
            var x=document.createElement('div');
            x.style.cssText='position:fixed;left:8px;top:8px;right:8px;z-index:2147483647;background:#900;color:#fff;font:14px monospace;padding:8px;white-space:pre-wrap';
            x.textContent='ERRORE JS: '+e.message+' ('+(e.filename||'')+':'+e.lineno+')';
            b.appendChild(x);
          });
        })();
        """
        cfg.userContentController.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let w = WKWebView(frame: .zero, configuration: cfg)
        w.isOpaque = false
        w.backgroundColor = .black
        w.scrollView.backgroundColor = .black
        w.scrollView.bounces = false
        w.scrollView.contentInsetAdjustmentBehavior = .never
        w.navigationDelegate = context.coordinator

        let fm = FileManager.default
        let base = Bundle.main.bundleURL
        var found: URL? = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "www")
        if found == nil { found = Bundle.main.url(forResource: "index", withExtension: "html") }
        if found == nil, let en = fm.enumerator(at: base, includingPropertiesForKeys: nil) {
            for case let u as URL in en where u.lastPathComponent == "index.html" { found = u; break }
        }
        if let u = found {
            w.loadFileURL(u, allowingReadAccessTo: base)
        } else {
            let list = ((try? fm.contentsOfDirectory(atPath: base.path)) ?? []).joined(separator: "<br>")
            w.loadHTMLString("<body style='background:#000;color:#fff;font:22px sans-serif;padding:40px'><h2>index.html non trovato nell'app</h2><p>Contenuto dell'app:</p><p>\(list)</p></body>", baseURL: nil)
        }
        return w
    }
    func updateUIView(_ v: WKWebView, context: Context) {}
    func makeCoordinator() -> Coordinator { Coordinator() }

    class Coordinator: NSObject, WKNavigationDelegate {
        func show(_ w: WKWebView, _ e: Error) {
            let m = e.localizedDescription.replacingOccurrences(of: "<", with: "&lt;")
            w.loadHTMLString("<body style='background:#000;color:#fff;font:22px sans-serif;padding:40px'><h2>Errore di caricamento</h2><p>\(m)</p></body>", baseURL: nil)
        }
        func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) { show(w, e) }
        func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { show(w, e) }
    }
}
