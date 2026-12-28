///|
test "CRLF, Unicode, longer closing fence and a blank source line" {
  let blocks = @sniptrail.scan(
    "示例\r\n  ~~~mbt run\r\nfirst\r\n\r\nthird\r\n~~~~",
  )
  assert_eq(blocks.length(), 1)
  assert_eq(blocks[0].open_line, 2)
  assert_eq(blocks[0].close_line, 6)
  assert_eq(blocks[0].body, "first\n\nthird")
  assert_eq(blocks[0].info, "mbt run")
}

///|
test "a tutorial demonstrating a fence does not schedule a hidden example" {
  let blocks = @sniptrail.scan("````md\n```mbt run\nfn main {}\n```\n````")
  assert_eq(blocks.length(), 1)
  assert_eq(blocks[0].info, "md")
  assert_eq(@sniptrail.scan("    ~~~mbt run\n    ~~~").length(), 0)
}

///|
test "mismatched delimiter is an input error at the opening line" {
  let outcome = Ok(@sniptrail.scan("title\n```mbt run\n~~~")) catch {
    e => Err(e)
  }
  guard outcome is Err(e) else { fail("mismatched fence was accepted") }
  assert_true(e.to_string().contains("line 2"))
}
