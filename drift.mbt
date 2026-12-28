///|
/// A cross-target mismatch belongs to the code block even without an
/// expected stdout block. Keep the first divergent output row in the message.
pub fn backend_difference(wasm : String, js : String) -> String? {
  guard compare_stdout(normalize_output(wasm), js, blank_row=!wasm.is_empty())
    is Some(delta) else {
    return None
  }
  let left = match delta.expected {
    Some(value) => @json.to_json(value).stringify()
    None => "<end>"
  }
  let right = match delta.actual {
    Some(value) => @json.to_json(value).stringify()
    None => "<end>"
  }
  let row = delta.offset + 1
  Some("output row \{row}: wasm-gc=\{left}, js=\{right}")
}

///|
#export_name("drift_message")
pub fn drift_message(wasm : String, js : String) -> String {
  backend_difference(wasm, js).unwrap_or("")
}
