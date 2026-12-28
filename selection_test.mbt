///|
test "selection includes stdout, but excludes intervening prose and unmarked code" {
  let doc =
    #|~~~mbt
    #|let a = 1
    #|~~~
    #|~~~mbt run
    #|fn main {}
    #|~~~
    #|~~~stdout
    #|~~~
    #|Next:
    #|~~~moonbit run
    #|fn main { println(42) }
    #|~~~
  for i in [0, 1, 2, 3, 9, 13] {
    assert_true(@sniptrail.example_at(doc, i) is None)
  }
  for i in [4, 5, 6, 7, 8, 10, 11, 12] {
    guard @sniptrail.example_at(doc, i) is Some(sample) else {
      fail("missed line \{i}")
    }
    assert_eq(sample.line, if i < 9 { 5 } else { 11 })
  }
}

///|
test "a bad source keeps its original error when selecting a line" {
  assert_true(@sniptrail.at_json("\n~~~mbt run", 3).contains("line 2"))
}
