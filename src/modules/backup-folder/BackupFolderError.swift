import Foundation

/// Why the picked backup folder couldn't be used (BackupFolderModule), in words the app shows
struct BackupFolderError: LocalizedError {
  let errorDescription: String?
  init(_ message: String) { errorDescription = message }
}
