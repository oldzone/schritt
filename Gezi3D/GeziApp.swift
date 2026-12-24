import SwiftUI

/// "3D Gezi": Roma, Floransa ve Venedik'in 3D sokakları.
/// Oyunun kendisi `Web` klasöründe (three.js). Bu Swift kodu onu telefona bağlar:
/// konum, pusula, adım, titreşim, Türkçe sesli tarif ve paylaşma.
@main
struct GeziApp: App {
    @Environment(\.scenePhase) private var phase

    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .statusBarHidden(true)
                .persistentSystemOverlays(.hidden)
                .defersSystemGestures(on: .all)
                .preferredColorScheme(.light)
        }
        .onChange(of: phase) { _, now in
            // Yürürken ekran kendi kendine kapanmasın.
            UIApplication.shared.isIdleTimerDisabled = (now == .active)
            if now != .active { GameBridge.shared.pause() } else { GameBridge.shared.resume() }
        }
    }
}
