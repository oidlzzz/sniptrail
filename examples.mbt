///|
/// Each opt-in example is a complete, standalone program. The optional stdout
/// block is bound only when there is no intervening prose or blank line.
#derive(ToJson)
pub(all) struct Example {
  line : Int32
  end_line : Int32
  code : String
  stdout : String?
  stdout_line : Int32?
}

///|
pub fn examples(text : String) -> Array[Example] raise {
  let blocks = scan(text)
  let result : Array[Example] = []
  for i, block in blocks {
    if block.info != "mbt run" && block.info != "moonbit run" {
      continue
    }
    if block.body.trim().is_empty() {
      fail("line \{block.open_line}: empty runnable example")
    }
    let next = i + 1
    let paired = next < blocks.length() &&
      blocks[next].info == "stdout" &&
      blocks[next].open_line == block.close_line + 1
    result.push({
      line: block.open_line + 1,
      end_line: if paired {
        blocks[next].close_line
      } else {
        block.close_line
      },
      code: block.body,
      stdout: if paired {
        Some(blocks[next].body)
      } else {
        None
      },
      stdout_line: if paired {
        Some(blocks[next].open_line + 1)
      } else {
        None
      },
    })
  }
  result
}
