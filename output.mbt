///|
/// offset counts from zero in the expected stdout block. For additional
/// output the location is its closing fence, where another line was needed.
#derive(ToJson)
pub(all) struct Difference {
  offset : Int32
  expected : String?
  actual : String?
}

///|
/// Treat one final line terminator from println as optional. Keep other
/// whitespace, including trailing spaces and additional blank lines.
pub fn normalize_output(s : String) -> String {
  let unix = s.replace_all(old="\r\n", new="\n")
  match unix.strip_suffix("\n") {
    Some(s) => s.to_owned()
    None => unix
  }
}

///|
/// A fence with zero rows and a fence with one blank row both have body "".
/// Use the delimiter positions to disambiguate them when the body is empty.
pub fn compare_stdout(
  expected : String,
  actual : String,
  blank_row~ : Bool = false,
) -> Difference? {
  let output = normalize_output(actual)
  let silence = expected.is_empty() && !blank_row
  if expected == output && silence == actual.is_empty() {
    return None
  }
  let want = if silence { [] } else { expected.split("\n").to_array() }
  let got = if actual.is_empty() { [] } else { output.split("\n").to_array() }
  let mut i = 0
  while i < want.length() && i < got.length() {
    if want[i] != got[i] {
      return Some({
        offset: i,
        expected: Some(want[i].to_owned()),
        actual: Some(got[i].to_owned()),
      })
    }
    i += 1
  }
  Some({
    offset: i,
    expected: if i < want.length() {
      Some(want[i].to_owned())
    } else {
      None
    },
    actual: if i < got.length() {
      Some(got[i].to_owned())
    } else {
      None
    },
  })
}
