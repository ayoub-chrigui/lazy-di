import "reflect-metadata";
import {
  Abstract,
  Container,
  Implements,
  Injectable,
  InjectAll,
  Optional,
} from "../src";

test("only tolerates missing tokens at optional positions", () => {
  @Abstract()
  abstract class Logger {}

  class Metrics {}

  @Injectable()
  class Config {}

  @Injectable()
  class Service {
    constructor(
      public config: Config,
      @Optional() public logger?: Logger,
      @Optional() public metrics?: Metrics,
    ) {}
  }

  const container = Container.create();
  const service = container.get(Service);
  expect(service.config).toBeInstanceOf(Config);
  expect(service.logger).toBeUndefined();
  expect(service.metrics).toBeUndefined();
  expect(() => container.get(Logger)).toThrow("No implementation found");
  expect(() => container.get(Metrics)).toThrow("@Injectable()");
});

test("resolves registered implementations and injectable classes with their scopes", () => {
  @Abstract()
  abstract class Logger {}

  @Injectable({ scope: "singleton" })
  @Implements(Logger)
  class ConsoleLogger extends Logger {}

  @Injectable()
  class Metrics {}

  @Injectable()
  class Service {
    constructor(
      @Optional() public logger?: Logger,
      @Optional() public metrics?: Metrics,
    ) {}
  }

  const container = Container.create();
  const service = container.get(Service);
  expect(service.logger).toBe(container.get(ConsoleLogger));
  expect(service.metrics).toBeInstanceOf(Metrics);
  expect(service.metrics).not.toBe(container.get(Service).metrics);
});

test("uses a typed default only when no constant is bound", () => {
  class Logger {}
  const fallback = new Logger();

  @Injectable()
  class Service {
    constructor(@Optional() public logger: Logger = fallback) {}
  }

  const root = Container.create();
  const child = root.createChildContainer();
  expect(child.get(Service).logger).toBe(fallback);

  const shared = new Logger();
  root.bindToConstantValue(Logger, shared);
  expect(child.get(Service).logger).toBe(shared);

  const override = new Logger();
  child.bindToConstantValue(Logger, override);
  expect(child.get(Service).logger).toBe(override);
  expect(root.get(Service).logger).toBe(shared);
});

test("requires a registered implementation to be resolvable", () => {
  @Abstract()
  abstract class Logger {}

  @Implements(Logger)
  class BrokenLogger extends Logger {}

  @Injectable()
  class Service {
    constructor(@Optional() public logger?: Logger) {}
  }

  expect(() => Container.create().get(Service)).toThrow(
    "Cannot resolve dependency BrokenLogger",
  );
});

test("propagates missing nested dependencies", () => {
  class Config {}

  @Injectable()
  class Logger {
    constructor(config: Config) {}
  }

  @Injectable()
  class Service {
    constructor(@Optional() public logger?: Logger) {}
  }

  expect(() => Container.create().get(Service)).toThrow(
    "Cannot resolve dependency Config",
  );
});

test("propagates constructor errors", () => {
  @Injectable()
  class Logger {
    constructor() {
      throw new Error("Logger failed");
    }
  }

  @Injectable()
  class Service {
    constructor(@Optional() public logger?: Logger) {}
  }

  expect(() => Container.create().get(Service)).toThrow("Logger failed");
});

test("inherits optional parameters only with the original constructor", () => {
  class Logger {}

  @Injectable()
  class Service {
    constructor(@Optional() public logger?: Logger) {}
  }

  @Injectable()
  class Inherited extends Service {}

  @Injectable()
  class Required extends Service {
    constructor(logger: Logger) {
      super(logger);
    }
  }

  const container = Container.create();
  expect(container.get(Inherited).logger).toBeUndefined();
  expect(() => container.get(Required)).toThrow("Cannot resolve dependency Logger");
});

test("rejects @Optional with @InjectAll in either order", () => {
  @Abstract()
  abstract class Handler {}

  const message = "@Optional() cannot be combined with @InjectAll()";
  expect(() => {
    @Injectable()
    class Service {
      constructor(@Optional() @InjectAll(Handler) handlers?: Handler[]) {}
    }
  }).toThrow(message);
  expect(() => {
    @Injectable()
    class Service {
      constructor(@InjectAll(Handler) @Optional() handlers?: Handler[]) {}
    }
  }).toThrow(message);
});

test("still validates unsupported tokens", () => {
  expect(() => {
    @Injectable()
    class Service {
      constructor(@Optional() name?: string) {}
    }
  }).toThrow("resolved to 'String'");
});

test("requires constructor metadata", () => {
  class Service {
    constructor(logger?: object) {}
  }

  expect(() => Optional()(Service, undefined, 0)).toThrow(
    "[Service] @Optional() requires constructor metadata",
  );
});
