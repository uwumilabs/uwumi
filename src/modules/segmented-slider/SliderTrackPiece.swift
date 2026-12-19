import UIKit

/// One piece of a `SegmentedSlider`'s track, in points from the track's start. Android cuts its track the same way from
/// JS (`trackPieces` in `NativeSlider.android.tsx`), with a gap at its thumb as Material's has.
struct SliderTrackPiece {
  let start: CGFloat
  let end: CGFloat
  let isActive: Bool
  let startsTrack: Bool
  let endsTrack: Bool

  /// The played part up to the thumb and the rest after it, each cut at `cuts` with `gap` between pieces. Cuts before
  /// `firstCut` or after `lastCut` are skipped: a segment starting or ending a moment from the video's start or end would
  /// leave a sliver at the track's round end.
  static func pieces(
    length: CGFloat,
    thumb: CGFloat,
    cuts: [CGFloat],
    firstCut: CGFloat,
    lastCut: CGFloat,
    gap: CGFloat
  ) -> [SliderTrackPiece] {
    let inner = cuts.filter { $0 > firstCut && $0 < lastCut }.sorted()
    let ranges = [(start: CGFloat(0), end: thumb, isActive: true), (start: thumb, end: length, isActive: false)]
    var pieces: [SliderTrackPiece] = []
    for range in ranges {
      var start = range.start
      for cut in inner where cut > start && cut < range.end {
        pieces.append(SliderTrackPiece(start: start, end: cut - gap / 2, isActive: range.isActive, length: length))
        start = cut + gap / 2
      }
      pieces.append(SliderTrackPiece(start: start, end: range.end, isActive: range.isActive, length: length))
    }
    return pieces.filter { $0.end - $0.start >= 1 }
  }

  private init(start: CGFloat, end: CGFloat, isActive: Bool, length: CGFloat) {
    self.start = start
    self.end = end
    self.isActive = isActive
    startsTrack = start <= 0
    endsTrack = end >= length
  }

  func roundedCorners(rightToLeft: Bool) -> CACornerMask {
    let left: CACornerMask = [.layerMinXMinYCorner, .layerMinXMaxYCorner]
    let right: CACornerMask = [.layerMaxXMinYCorner, .layerMaxXMaxYCorner]
    var corners: CACornerMask = []
    if startsTrack { corners.formUnion(rightToLeft ? right : left) }
    if endsTrack { corners.formUnion(rightToLeft ? left : right) }
    return corners
  }
}
