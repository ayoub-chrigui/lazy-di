import "reflect-metadata";
import { Abstract, Container, Injectable, InjectAll, RegisterAs } from "../src";

test("injects members in registration order and resolves their dependencies", () => {
  @Abstract()
  abstract class Handler {}

  @Injectable()
  class Logger {}

  @Injectable()
  @RegisterAs(Handler)
  class EmailHandler implements Handler {
    constructor(public logger: Logger) {}
  }

  @Injectable()
  @RegisterAs(Handler)
  class SmsHandler implements Handler {}

  @Injectable()
  class Dispatcher {
    constructor(@InjectAll(Handler) public handlers: Handler[]) {}
  }

  const container = Container.create();
  const { handlers } = container.get(Dispatcher);

  expect(handlers).toHaveLength(2);
  expect(handlers[0]).toBeInstanceOf(EmailHandler);
  expect((handlers[0] as EmailHandler).logger).toBeInstanceOf(Logger);
  expect(handlers[1]).toBeInstanceOf(SmsHandler);
  expect(container.getMembersOf(Handler)).toEqual([EmailHandler, SmsHandler]);
});

test("resolves multiple collections alongside ordinary parameters, including empty collections", () => {
  @Abstract()
  abstract class Handler {}

  @Abstract()
  abstract class Filter {}

  @Injectable()
  @RegisterAs(Filter)
  class RequestFilter implements Filter {}

  @Injectable()
  class Logger {}

  @Injectable()
  class Dispatcher {
    constructor(
      @InjectAll(Handler) public handlers: Handler[],
      public logger: Logger,
      @InjectAll(Filter) public filters: Filter[],
    ) {}
  }

  const dispatcher = Container.create().get(Dispatcher);
  expect(dispatcher.handlers).toEqual([]);
  expect(dispatcher.logger).toBeInstanceOf(Logger);
  expect(dispatcher.filters).toEqual([expect.any(RequestFilter)]);
});

test("respects member scopes and child container overrides", () => {
  @Abstract()
  abstract class Handler {}

  @Injectable({ scope: "singleton" })
  @RegisterAs(Handler)
  class SharedHandler implements Handler {}

  @Injectable({ scope: "transient" })
  @RegisterAs(Handler)
  class TransientHandler implements Handler {}

  @Injectable()
  class Dispatcher {
    constructor(@InjectAll(Handler) public handlers: Handler[]) {}
  }

  const root = Container.create();
  const first = root.get(Dispatcher);
  const second = root.get(Dispatcher);
  expect(first.handlers[0]).toBe(root.get(SharedHandler));
  expect(second.handlers[0]).toBe(first.handlers[0]);
  expect(second.handlers[1]).not.toBe(first.handlers[1]);

  const child = root.createChildContainer();
  const override = new SharedHandler();
  child.bindToConstantValue(SharedHandler, override);
  expect(child.get(Dispatcher).handlers[0]).toBe(override);
  expect(root.get(Dispatcher).handlers[0]).toBe(first.handlers[0]);
});

test("inherits collection injection only when inheriting the constructor", () => {
  @Abstract()
  abstract class Handler {}

  @Injectable()
  @RegisterAs(Handler)
  class EmailHandler implements Handler {}

  @Injectable()
  class Dispatcher {
    constructor(@InjectAll(Handler) public handlers: Handler[]) {}
  }

  @Injectable()
  class Inherited extends Dispatcher {}

  @Injectable()
  class Custom extends Dispatcher {
    constructor(public email: EmailHandler) {
      super([email]);
    }
  }

  const container = Container.create();
  expect(container.get(Inherited).handlers).toEqual([expect.any(EmailHandler)]);
  expect(container.get(Custom).email).toBeInstanceOf(EmailHandler);
});

test("rejects @InjectAll on a non-array at decoration time", () => {
  @Abstract()
  abstract class Handler {}

  @Injectable()
  class Logger {}

  expect(() => {
    @Injectable()
    class Dispatcher {
      constructor(
        public logger: Logger,
        @InjectAll(Handler) public handler: Handler,
      ) {}
    }
  }).toThrow("[Dispatcher] @InjectAll() requires an array at parameter index 1.");
});

test("rejects an undecorated array next to a decorated array", () => {
  @Abstract()
  abstract class Handler {}

  expect(() => {
    @Injectable()
    class Dispatcher {
      constructor(
        @InjectAll(Handler) public handlers: Handler[],
        public other: Handler[],
      ) {}
    }
  }).toThrow("parameter at index 1 resolved to 'Array'");
});

test("requires an @Abstract token", () => {
  abstract class Handler {}

  expect(() => {
    @Injectable()
    class Dispatcher {
      constructor(@InjectAll(Handler) public handlers: Handler[]) {}
    }
  }).toThrow("Handler must be decorated with @Abstract()");
});

test("reports missing constructor metadata", () => {
  @Abstract()
  abstract class Handler {}

  class Dispatcher {
    constructor(public handlers: Handler[]) {}
  }

  expect(() => InjectAll(Handler)(Dispatcher, undefined, 0)).toThrow(
    "[Dispatcher] @InjectAll() requires constructor metadata. Enable emitDecoratorMetadata.",
  );
});
