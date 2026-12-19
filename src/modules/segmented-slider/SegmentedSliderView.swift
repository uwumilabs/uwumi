// The app target imports Expo modules as internal (see AppDelegate.swift)
internal import ExpoModulesCore
import UIKit

/// SegmentedSliderModule's view: a `SegmentedSlider` that reports its value, and when a drag that moves it starts and
/// ends (a touch that doesn't move it reports neither, as on Android)
final class SegmentedSliderView: ExpoView {
  let onValueChange = EventDispatcher()
  let onSlidingStart = EventDispatcher()
  let onSlidingEnd = EventDispatcher()

  /// The value JS last sent
  var value: Float = 0 {
    didSet { needsValue = true }
  }
  var minimum: Float = 0 {
    didSet {
      slider.minimumValue = minimum
      needsValue = true
    }
  }
  var maximum: Float = 1 {
    didSet {
      slider.maximumValue = maximum
      needsValue = true
    }
  }
  let slider = SegmentedSlider()

  /// A new value or range from JS, applied once every prop of the update is in: a range that grew back must not leave
  /// the thumb where the smaller one clamped it
  private var needsValue = false
  private var sentValue: Float?
  private var isSliding = false

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    addSubview(slider)
    slider.addTarget(self, action: #selector(valueChanged), for: .valueChanged)
    slider.addTarget(self, action: #selector(trackingEnded), for: [.touchUpInside, .touchUpOutside, .touchCancel])
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    slider.frame = bounds
  }

  /// A value JS sends while the thumb is dragged is dropped, as the thumb belongs to the finger until it lets go
  func applyProps() {
    if needsValue && !slider.isTracking {
      slider.value = value
      sentValue = slider.value
    }
    needsValue = false
  }

  @objc private func valueChanged() {
    let step = slider.step
    if step > 0 {
      slider.value = minimum + ((slider.value - minimum) / step).rounded() * step
    }
    guard slider.value != sentValue else {
      return
    }
    sentValue = slider.value
    if !isSliding {
      isSliding = true
      onSlidingStart()
    }
    onValueChange(["value": slider.value])
    // VoiceOver adjusts the value with no touch, so each change is a whole drag
    if !slider.isTracking {
      trackingEnded()
    }
  }

  @objc private func trackingEnded() {
    guard isSliding else {
      return
    }
    isSliding = false
    onSlidingEnd()
  }
}
