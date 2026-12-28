///|
test "diagnostics refer to the Markdown source and skip warnings" {
  let rows =
    #|building ...
    #|{"level":"warning","message":"first warning","loc":"1:1-1:3"}
    #|{"level":"error","message":"unbound id","loc":"2:11-2:15","path":"C:\\docs here\\case.mbt"}
  guard @sniptrail.diagnostic(rows, 13) is Some(d) else {
    fail("missing diagnostic")
  }
  assert_eq(d.line, 14)
  assert_eq(d.column, 11)
  assert_eq(d.message, "unbound id")
}

///|
test "missing, zero or broken line numbers do not invent a position" {
  for loc in ["", "a:4-1:6", "0:1-1:1", "1:0-1:2", "555555555555:5-2:3"] {
    let input = "{\"level\":\"error\",\"message\":\"x\",\"loc\":\"\{loc}\"}"
    assert_true(@sniptrail.diagnostic(input, 1) is None)
  }
}
