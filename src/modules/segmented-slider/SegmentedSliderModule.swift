// The app target imports Expo modules as internal (see AppDelegate.swift), so this module is internal too
internal import ExpoModulesCore
import UIKit

/// The system slider with its track drawn in pieces, cut where a video's intro and outro begin and end, as Android's
/// seek bar is. SwiftUI's `Slider` has no track of its own to draw, and pieces drawn over it from JS can't cut it.
@ExpoModule("SegmentedSliderModule")
final class SegmentedSliderModule: Module {
  func definition() -> ModuleDefinition {
    View(SegmentedSliderView.self) {
      Events("onValueChange", "onSlidingStart", "onSlidingEnd")

      Prop("value") { (view: SegmentedSliderView, value: Double) in
        view.value = Float(value)
      }
      Prop("min") { (view: SegmentedSliderView, min: Double) in
        view.minimum = Float(min)
      }
      Prop("max") { (view: SegmentedSliderView, max: Double) in
        view.maximum = Float(max)
      }
      Prop("step") { (view: SegmentedSliderView, step: Double?) in
        view.slider.step = Float(step ?? 0)
      }
      Prop("cuts") { (view: SegmentedSliderView, cuts: [Double]?) in
        view.slider.cuts = (cuts ?? []).map { Float($0) }
      }
      Prop("activeColor") { (view: SegmentedSliderView, color: UIColor) in
        view.slider.activeColor = color
      }
      Prop("inactiveColor") { (view: SegmentedSliderView, color: UIColor) in
        view.slider.inactiveColor = color
      }
      Prop("rtl") { (view: SegmentedSliderView, rtl: Bool?) in
        view.slider.semanticContentAttribute = rtl == true ? .forceRightToLeft : .unspecified
      }
      Prop("disabled") { (view: SegmentedSliderView, disabled: Bool?) in
        view.slider.isEnabled = disabled != true
      }
      Prop("identifier") { (view: SegmentedSliderView, identifier: String?) in
        view.slider.accessibilityIdentifier = identifier
      }

      OnViewDidUpdateProps { (view: SegmentedSliderView) in
        view.applyProps()
      }
    }
  }
}
