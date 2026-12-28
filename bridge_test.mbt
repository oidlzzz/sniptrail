///|
test "wire format distinguishes a parse error from an empty document" {
  assert_eq(@sniptrail.plan_json("no code"), "{\"examples\":[]}")
  assert_true(@sniptrail.plan_json("~~~mbt run").contains("error"))
  assert_true(
    @sniptrail.plan_json("~~~mbt run\nfn main {}\n~~~").contains("fn main {}"),
  )
  assert_eq(@sniptrail.diagnostic_json("", 2), "null")
  assert_eq(@sniptrail.mismatch_json("ok", "ok\n"), "null")
}
