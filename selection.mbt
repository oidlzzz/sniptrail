///|
/// An editor can ask for just the example under the cursor. Include both
/// delimiters, the program and its optional expected output. Fence closing
/// lines are taken from scan() to distinguish a blank line from an empty body.
pub fn example_at(document : String, line : Int32) -> Example? raise {
  if line < 1 {
    return None
  }
  for item in examples(document) {
    if line < item.line - 1 {
      break
    }
    if line <= item.end_line {
      return Some(item)
    }
  }
  None
}

///|
#export_name("at_json")
pub fn at_json(document : String, line : Int32) -> String {
  try {
    let selected = example_at(document, line)
    let items = match selected {
      Some(item) => [item]
      None => []
    }
    let response : Json = { "examples": @json.to_json(items) }
    response.stringify()
  } catch {
    // Use the normal plan error format (e.g. an unclosed fence).
    _ => plan_json(document)
  }
}
