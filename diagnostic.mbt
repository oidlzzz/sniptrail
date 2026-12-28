///|
/// A position in the original Markdown file, not the temporary program.
#derive(ToJson)
pub(all) struct Diagnostic {
  line : Int32
  column : Int32
  message : String
}

///|
fn coordinate(s : StringView) -> Int32? {
  if s.is_empty() || s.length() > 8 {
    return None
  }
  let mut n = 0
  for c in s {
    let digit = c.to_int() - '0'.to_int()
    if digit < 0 || digit > 9 {
      return None
    }
    n = 10 * n + digit
  }
  if n > 0 {
    Some(n)
  } else {
    None
  }
}

///|
/// Read the first error in the line-delimited output from moon --output-json.
/// Ignore plain log lines or warnings. The loc field is independent of paths,
/// including Windows drive letters and folders with spaces.
pub fn diagnostic(stderr : String, start : Int32) -> Diagnostic? {
  for row in stderr.split("\n") {
    let obj = @json.parse(row) catch { _ => continue }
    guard obj
      is {
        "level": String("error"),
        "message": String(message),
        "loc": String(loc),
        ..
      } else {
      continue
    }
    // moon gives package-level errors (e.g. a missing main) a zero range.
    if loc == "0:0-0:0" &&
      obj is { "$message_type": String("diagnostic"), "path": String(""), .. } {
      return Some({ line: start, column: 1, message, })
    }
    guard loc.split_once("-") is Some((position, _)) else { continue }
    guard position.split_once(":") is Some((line, col)) else { continue }
    guard coordinate(line) is Some(offset) else { continue }
    guard coordinate(col) is Some(column) else { continue }
    return Some({ line: start + offset - 1, column, message, })
  }
  None
}
