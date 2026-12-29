import { Optional } from "../src";

class Logger {}

class Required {
  constructor(
    // @ts-expect-error A different optional parameter does not make logger optional.
    @Optional() logger: Logger,
    other?: Logger,
  ) {}
}

class RequiredUnion {
  constructor(
    // @ts-expect-error Accepting undefined does not make the parameter optional.
    @Optional() logger: Logger | undefined,
  ) {}
}
