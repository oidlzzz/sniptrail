///|
/// One fenced block. Lines are 1-based and include the two delimiters.
#derive(ToJson)
pub(all) struct Fence {
  info : String
  open_line : Int32
  close_line : Int32
  body : String
}

///|
/// Only top-level Markdown fences are accepted. Do not interpret a shorter
/// fence embedded in an outer example as a new example.
fn delimiter(line : String) -> (String, String)? {
  let clean = line.trim_start(chars=" ")
  if line.length() - clean.length() > 3 || clean.length() < 3 {
    return None
  }
  let marker = if clean.has_prefix("```") {
    "`"
  } else if clean.has_prefix("~~~") {
    "~"
  } else {
    return None
  }
  let tail = clean.trim_start(chars=marker)
  if marker == "`" && tail.contains("`") {
    return None
  }
  Some((marker.repeat(clean.length() - tail.length()), tail.trim().to_owned()))
}

///|
/// Preserve empty lines and the indentation of the user's code.
pub fn scan(text : String) -> Array[Fence] raise {
  // A UTF-8 signature belongs to the file, never to an interior code row.
  let source = match text.strip_prefix("\u{FEFF}") {
    Some(rest) => rest.to_owned()
    None => text
  }
  let lines = source
    .replace_all(old="\r\n", new="\n")
    .replace_all(old="\r", new="\n")
    .split("\n")
    .to_array()
  let result : Array[Fence] = []
  let mut i = 0
  while i < lines.length() {
    guard delimiter(lines[i].to_owned()) is Some((mark, info)) else {
      i += 1
      continue
    }
    let open_line = i + 1
    i += 1
    let body : Array[String] = []
    while i < lines.length() {
      if delimiter(lines[i].to_owned()) is Some((candidate, "")) &&
        candidate.has_prefix(mark) {
        break
      }
      body.push(lines[i].to_owned())
      i += 1
    }
    if i == lines.length() {
      fail("line \{open_line}: unclosed Markdown fence")
    }
    result.push({ info, open_line, close_line: i + 1, body: body.join("\n"), })
    i += 1
  }
  result
}
