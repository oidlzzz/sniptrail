///|
test "small platform output conventions are equivalent" {
  assert_eq(@sniptrail.drift_message("a\r\nb\r\n", "a\nb\n"), "")
  assert_eq(@sniptrail.drift_message("hi", "hi\n"), "")
}

///|
test "a single newline on just one backend is drift" {
  assert_eq(
    @sniptrail.drift_message("\n", ""),
    "output row 1: wasm-gc=\"\", js=<end>",
  )
  assert_eq(
    @sniptrail.drift_message("", "\r\n"),
    "output row 1: wasm-gc=<end>, js=\"\"",
  )
  assert_eq(@sniptrail.drift_message("\r\n", "\n"), "")
}

///|
test "drift in row two survives JSON escaping" {
  assert_eq(
    @sniptrail.drift_message("ok\n42\n", "ok\n\"42\"\n"),
    "output row 2: wasm-gc=\"42\", js=\"\\\"42\\\"\"",
  )
  assert_eq(
    @sniptrail.drift_message("a\nb\n", "a\n"),
    "output row 2: wasm-gc=\"b\", js=<end>",
  )
}
