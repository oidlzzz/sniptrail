///|
test "explicit opt in only, preserve whitespace and source locations" {
  let source =
    #|~~~mbt
    #|a fragment for display only
    #|~~~
    #|```moonbit run
    #|fn main { println(" hi") }
    #|```
    #|```stdout
    #| hi
    #|```
    #|~~~mbt run
    #|fn main {}
    #|~~~
    #|Something else
    #|~~~stdout
    #|unrelated
    #|~~~
  let cases = @sniptrail.examples(source)
  assert_eq(cases.length(), 2)
  assert_eq(cases[0].line, 5)
  assert_eq(cases[0].stdout, Some(" hi"))
  assert_eq(cases[0].stdout_line, Some(8))
  assert_eq(cases[1].stdout, None)
  assert_eq(cases[1].line, 11)
}

///|
test "an explicit expectation of silence differs from no expectation" {
  let cases = @sniptrail.examples("~~~mbt run\nfn main {}\n~~~\n~~~stdout\n~~~")
  assert_eq(cases[0].stdout, Some(""))
  assert_eq(cases[0].stdout_line, Some(5))
}

///|
test "reject empty examples" {
  let valid = try {
    ignore(@sniptrail.examples("~~~mbt run\n  \n~~~"))
    true
  } catch {
    _ => false
  }
  assert_false(valid)
}
