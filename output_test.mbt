///|
test "accept CRLF and one final newline without erasing whitespace" {
  assert_true(@sniptrail.compare_stdout("一\n二", "一\r\n二\r\n") is None)
  assert_true(@sniptrail.compare_stdout("hi ", "hi\n") is Some(_))
  assert_true(@sniptrail.compare_stdout("hi", "hi\n\n") is Some(_))
}

///|
test "the first different line points to the assertion, including Unicode" {
  let diff = @sniptrail.compare_stdout("a\n🌙\nc", "a\n月\nd")
  guard diff is Some(d) else { fail("missed output mismatch") }
  assert_eq(d.offset, 1)
  assert_eq(d.expected, Some("🌙"))
  assert_eq(d.actual, Some("月"))
}

///|
test "distinguish missing from extra lines" {
  guard @sniptrail.compare_stdout("x\ny", "x") is Some(a) else {
    fail("missing line")
  }
  assert_eq(a.actual, None)
  guard @sniptrail.compare_stdout("x", "x\ny") is Some(b) else {
    fail("extra line")
  }
  assert_eq(b.expected, None)
  assert_eq(b.actual, Some("y"))
}

///|
test "silence and one blank output line are different" {
  assert_true(@sniptrail.compare_stdout("", "") is None)
  guard @sniptrail.compare_stdout("", "\r\n") is Some(extra) else {
    fail("a blank line counted as silence")
  }
  assert_eq(extra.expected, None)
  assert_eq(extra.actual, Some(""))
  guard @sniptrail.compare_stdout("ok", "") is Some(missing) else {
    fail("missed missing output")
  }
  assert_eq(missing.actual, None)
  assert_true(@sniptrail.compare_stdout("a\n", "a\n\n") is None)
}
