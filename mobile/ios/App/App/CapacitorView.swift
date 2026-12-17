import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        PageViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

class PageViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        // Glisser depuis le bord gauche : page précédente (un iPhone n'a pas de bouton « retour »).
        webView?.allowsBackForwardNavigationGestures = true
    }
}
