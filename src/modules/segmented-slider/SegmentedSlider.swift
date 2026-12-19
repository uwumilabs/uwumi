import UIKit

/// A system slider whose track is drawn in pieces, cut at `cuts`, under its own thumb. The system's track is made clear
/// and the pieces follow the thumb as it moves, without a round trip through JS.
final class SegmentedSlider: UISlider {
  var cuts: [Float] = [] {
    didSet { setNeedsLayout() }
  }
  /// Snaps to multiples of this from the minimum; continuous when 0
  var step: Float = 0
  var activeColor: UIColor = .tintColor {
    didSet { setNeedsLayout() }
  }
  var inactiveColor: UIColor = .systemFill {
    didSet { setNeedsLayout() }
  }
  override var isEnabled: Bool {
    didSet { track.alpha = isEnabled ? 1 : 0.5 }
  }
  override var minimumValue: Float {
    didSet { setNeedsLayout() }
  }
  override var maximumValue: Float {
    didSet { setNeedsLayout() }
  }
  override var semanticContentAttribute: UISemanticContentAttribute {
    didSet { setNeedsLayout() }
  }

  private static let cutGap: CGFloat = 3
  private let track = UIView()
  private var pieces: [UIView] = []

  override init(frame: CGRect) {
    super.init(frame: frame)
    minimumTrackTintColor = .clear
    maximumTrackTintColor = .clear
    track.isUserInteractionEnabled = false
    insertSubview(track, at: 0)
    addTarget(self, action: #selector(valueDidChange), for: .valueChanged)
  }

  required init?(coder: NSCoder) {
    fatalError("init(coder:) is not supported")
  }

  override var value: Float {
    didSet { setNeedsLayout() }
  }

  override func setValue(_ value: Float, animated: Bool) {
    super.setValue(value, animated: animated)
    setNeedsLayout()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    sendSubviewToBack(track)
    layoutPieces()
  }

  @objc private func valueDidChange() {
    setNeedsLayout()
  }

  // VoiceOver moves a stepped slider by a step (a page), not UIKit's tenth of the range, which the snap can round away
  override func accessibilityIncrement() {
    guard step > 0 else {
      return super.accessibilityIncrement()
    }
    adjustValue(by: step)
  }

  override func accessibilityDecrement() {
    guard step > 0 else {
      return super.accessibilityDecrement()
    }
    adjustValue(by: -step)
  }

  private func adjustValue(by delta: Float) {
    setValue(value + delta, animated: false)
    sendActions(for: .valueChanged)
  }

  private func layoutPieces() {
    let trackFrame = trackRect(forBounds: bounds)
    track.frame = bounds
    let roundEnd = trackFrame.height / 2
    // Values map onto the thumb's travel, which stops half a thumb short of each end of the track
    let shapes = SliderTrackPiece.pieces(
      length: trackFrame.width,
      thumb: distanceFromStart(of: value, in: trackFrame),
      cuts: cuts.map { distanceFromStart(of: $0, in: trackFrame) },
      firstCut: distanceFromStart(of: minimumValue, in: trackFrame) + roundEnd,
      lastCut: distanceFromStart(of: maximumValue, in: trackFrame) - roundEnd,
      gap: Self.cutGap
    )
    while pieces.count < shapes.count {
      let piece = UIView()
      piece.layer.cornerCurve = .continuous
      track.addSubview(piece)
      pieces.append(piece)
    }
    let isRightToLeft = effectiveUserInterfaceLayoutDirection == .rightToLeft
    for (index, piece) in pieces.enumerated() {
      guard index < shapes.count else {
        piece.isHidden = true
        continue
      }
      let shape = shapes[index]
      piece.isHidden = false
      piece.backgroundColor = shape.isActive ? activeColor : inactiveColor
      let x = isRightToLeft ? trackFrame.maxX - shape.end : trackFrame.minX + shape.start
      piece.frame = CGRect(x: x, y: trackFrame.minY, width: shape.end - shape.start, height: trackFrame.height)
      piece.layer.cornerRadius = trackFrame.height / 2
      piece.layer.maskedCorners = shape.roundedCorners(rightToLeft: isRightToLeft)
    }
  }

  /// Where the thumb's centre sits for `value`, measured from the track's start (its right end in right to left)
  private func distanceFromStart(of value: Float, in trackFrame: CGRect) -> CGFloat {
    let center = thumbRect(forBounds: bounds, trackRect: trackFrame, value: value).midX
    return effectiveUserInterfaceLayoutDirection == .rightToLeft ? trackFrame.maxX - center : center - trackFrame.minX
  }
}
