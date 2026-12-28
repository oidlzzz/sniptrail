///|
test "small platform output conventions are equivalent" {
  assert_eq(@sniptrail.drift_message("a\r\nb\r\n", "a\nb\n"), "")
  assert_eq(@sniptrail.drift_message("hi", "hi\n"), "")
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
