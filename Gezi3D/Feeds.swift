import CoreLocation
import CoreMotion
import UIKit

/// GPS: her yeni konumu oyuna iletir.
final class PlaceFeed: NSObject, CLLocationManagerDelegate {
    var emit: (([String: Any]) -> Void)?
    var onHeadingAccuracy: ((Double) -> Void)?
    var onReady: (() -> Void)?
    private let manager = CLLocationManager()
    private var wanted = false

    override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyBestForNavigation
        manager.distanceFilter = kCLDistanceFilterNone
        manager.activityType = .fitness
        manager.headingFilter = 2
        manager.pausesLocationUpdatesAutomatically = false
    }

    func start() {
        wanted = true
        proceed(manager.authorizationStatus)
    }

    func stop() {
        wanted = false
        manager.stopUpdatingLocation()
        manager.stopUpdatingHeading()
    }

    private func proceed(_ status: CLAuthorizationStatus) {
        guard wanted else { return }
        switch status {
        case .notDetermined:
            manager.requestWhenInUseAuthorization()
        case .authorizedWhenInUse, .authorizedAlways:
            if manager.accuracyAuthorization == .reducedAccuracy {
                manager.requestTemporaryFullAccuracyAuthorization(withPurposeKey: "Sokak")
            }
            manager.startUpdatingLocation()
            if CLLocationManager.headingAvailable() { manager.startUpdatingHeading() }
            onReady?()
        default:
            emit?(["t": "locfail", "why": "denied"])
        }
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        proceed(manager.authorizationStatus)
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let l = locations.last, l.horizontalAccuracy >= 0, abs(l.timestamp.timeIntervalSinceNow) < 15 else { return }
        emit?(["t": "loc", "lat": l.coordinate.latitude, "lon": l.coordinate.longitude, "acc": l.horizontalAccuracy,
               "speed": l.speed, "course": l.course, "ts": l.timestamp.timeIntervalSince1970 * 1000])
    }

    func locationManager(_ manager: CLLocationManager, didUpdateHeading heading: CLHeading) {
        onHeadingAccuracy?(heading.headingAccuracy)
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        if (error as? CLError)?.code == .denied { emit?(["t": "locfail", "why": "denied"]) }
    }

    func locationManagerShouldDisplayHeadingCalibration(_ manager: CLLocationManager) -> Bool { true }
}

/// Telefonun baktığı yön (gerçek kuzeye göre), eğimi ve adımlar.
final class MotionFeed {
    var emit: (([String: Any]) -> Void)?
    var accuracy = 15.0
    var countSteps = false
    private let manager = CMMotionManager()
    private let queue: OperationQueue = {
        let q = OperationQueue()
        q.maxConcurrentOperationCount = 1
        q.qualityOfService = .userInteractive
        return q
    }()
    private var count = 0
    private var up = SIMD3<Double>(0, 1, 0)
    private var smooth = 0.0
    private var lastStep = 0.0
    private var rising = false

    func start(trueNorth: Bool) {
        guard manager.isDeviceMotionAvailable, !manager.isDeviceMotionActive else { return }
        let frames = CMMotionManager.availableAttitudeReferenceFrames()
        let frame: CMAttitudeReferenceFrame = trueNorth && frames.contains(.xTrueNorthZVertical) ? .xTrueNorthZVertical
            : frames.contains(.xMagneticNorthZVertical) ? .xMagneticNorthZVertical : .xArbitraryZVertical
        manager.deviceMotionUpdateInterval = 1.0 / 50
        manager.showsDeviceMovementDisplay = true
        manager.startDeviceMotionUpdates(using: frame, to: queue) { [weak self] motion, error in
            if let motion {
                self?.handle(motion)
            } else if error != nil, frame == .xTrueNorthZVertical {
                self?.manager.stopDeviceMotionUpdates() // gerçek kuzey bulunamadı, manyetik kuzeyle sürdür
                self?.start(trueNorth: false)
            }
        }
    }

    func stop() { manager.stopDeviceMotionUpdates() }

    private func handle(_ motion: CMDeviceMotion) {
        count += 1
        if countSteps { step(motion) }
        guard count % 3 == 0 else { return }
        if count % 30 == 0 { readOrientation() }

        // Satırlar: telefonun x, y, z eksenleri dünya çerçevesinde (x kuzey, y batı, z yukarı).
        // Hangi yönde yazıldığı yer çekimiyle sınanır; ters geliyorsa matris çevrilir.
        let m = motion.attitude.rotationMatrix, g = motion.gravity
        let rowFit = abs(m.m13 + g.x) + abs(m.m23 + g.y) + abs(m.m33 + g.z)
        let columnFit = abs(m.m31 + g.x) + abs(m.m32 + g.y) + abs(m.m33 + g.z)
        let x: SIMD3<Double>, y: SIMD3<Double>, z: SIMD3<Double>
        if rowFit <= columnFit {
            x = SIMD3(m.m11, m.m12, m.m13); y = SIMD3(m.m21, m.m22, m.m23); z = SIMD3(m.m31, m.m32, m.m33)
        } else {
            x = SIMD3(m.m11, m.m21, m.m31); y = SIMD3(m.m12, m.m22, m.m32); z = SIMD3(m.m13, m.m23, m.m33)
        }
        // Telefon yatıkken üst kenarının, dikken arka yüzünün gösterdiği yön: ikisinin toplamı ikisinde de doğru.
        let ahead = x * up.x + y * up.y - z
        guard ahead.x * ahead.x + ahead.y * ahead.y > 0.02 else { return }
        var heading = atan2(-ahead.y, ahead.x) * 180 / .pi
        if heading < 0 { heading += 360 }
        emit?(["t": "head", "h": heading, "a": accuracy])
        emit?(["t": "tilt", "p": asin(max(-1, min(1, -z.z)))])
    }

    /// Basit adım sayar: yukarı aşağı sarsıntının tepeleri.
    private func step(_ motion: CMDeviceMotion) {
        let a = motion.userAcceleration, g = motion.gravity
        let vertical = -(a.x * g.x + a.y * g.y + a.z * g.z)
        smooth += (vertical - smooth) * 0.3
        let now = motion.timestamp
        if smooth > 0.075, !rising, now - lastStep > 0.3 {
            rising = true
            lastStep = now
            emit?(["t": "step", "m": 0.72])
        } else if smooth < 0.01 {
            rising = false
        }
    }

    private func readOrientation() {
        DispatchQueue.main.async { [weak self] in
            let scene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
            let v: SIMD3<Double>
            switch scene?.interfaceOrientation {
            case .landscapeRight: v = SIMD3(1, 0, 0)
            case .landscapeLeft: v = SIMD3(-1, 0, 0)
            case .portraitUpsideDown: v = SIMD3(0, -1, 0)
            default: v = SIMD3(0, 1, 0)
            }
            self?.queue.addOperation { self?.up = v }
        }
    }
}
