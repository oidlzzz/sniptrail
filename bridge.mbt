///|
/// One boundary between the portable MoonBit core and a host that runs moon.
/// Encoding parse failures as data lets the CLI keep scanning other files.
#export_name("plan_json")
pub fn plan_json(document : String) -> String {
  try {
    let items = examples(document)
    let payload : Json = { "examples": @json.to_json(items) }
    payload.stringify()
  } catch {
    e => {
      let message = e.to_string()
      let reason = match message.rev_after("FAILED: ") {
        Some(s) => s.to_owned()
        None => message
      }
      let payload : Json = { "error": reason }
      payload.stringify()
    }
  }
}

///|
#export_name("diagnostic_json")
pub fn diagnostic_json(stderr : String, start : Int32) -> String {
  match diagnostic(stderr, start) {
    Some(d) => @json.to_json(d).stringify()
    None => "null"
  }
}

///|
#export_name("mismatch_json")
pub fn mismatch_json(expected : String, actual : String) -> String {
  block_mismatch_json(expected, actual, false)
}

///|
#export_name("block_mismatch_json")
pub fn block_mismatch_json(
  expected : String,
  actual : String,
  blank_row : Bool,
) -> String {
  match compare_stdout(expected, actual, blank_row~) {
    Some(d) => @json.to_json(d).stringify()
    None => "null"
  }
}
