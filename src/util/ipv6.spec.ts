import { isBracketed, unwrapIpv6, wrapIpv6 } from "util/ipv6";

describe("isBracketed", () => {
  it("detects a bracketed address", () => {
    expect(isBracketed("[fd42::5]")).toBe(true);
  });

  it("rejects an unbracketed or half bracketed address", () => {
    expect(isBracketed("fd42::5")).toBe(false);
    expect(isBracketed("[fd42::5")).toBe(false);
    expect(isBracketed("fd42::5]")).toBe(false);
  });
});

describe("unwrapIpv6", () => {
  it("strips the brackets", () => {
    expect(unwrapIpv6("[2001:db8::1]")).toBe("2001:db8::1");
  });

  it("keeps an unbracketed address", () => {
    expect(unwrapIpv6("10.0.0.1")).toBe("10.0.0.1");
  });
});

describe("wrapIpv6", () => {
  it("wraps compressed and full IPv6 addresses", () => {
    expect(wrapIpv6("::")).toBe("[::]");
    expect(wrapIpv6("::1")).toBe("[::1]");
    expect(wrapIpv6("fd42::5")).toBe("[fd42::5]");
    expect(wrapIpv6("2001:0db8:0000:0000:0000:0000:0000:0001")).toBe(
      "[2001:0db8:0000:0000:0000:0000:0000:0001]",
    );
  });

  it("wraps mixed case, zone id and IPv4 mapped addresses", () => {
    expect(wrapIpv6("FD42::aB:5")).toBe("[FD42::aB:5]");
    expect(wrapIpv6("fe80::1%eth0")).toBe("[fe80::1%eth0]");
    expect(wrapIpv6("::ffff:192.0.2.1")).toBe("[::ffff:192.0.2.1]");
  });

  it("wraps IPv6 subnets, ranges and lists as a whole", () => {
    expect(wrapIpv6("fd42::/64")).toBe("[fd42::/64]");
    expect(wrapIpv6("fd42::1-fd42::9")).toBe("[fd42::1-fd42::9]");
    expect(wrapIpv6("fd42::1,fd42::2")).toBe("[fd42::1,fd42::2]");
  });

  it("keeps an already bracketed address", () => {
    expect(wrapIpv6("[fd42::5]")).toBe("[fd42::5]");
  });

  it("keeps IPv4 addresses, names and wildcards", () => {
    expect(wrapIpv6("10.0.0.1")).toBe("10.0.0.1");
    expect(wrapIpv6("10.0.0.0/24")).toBe("10.0.0.0/24");
    expect(wrapIpv6("@internal")).toBe("@internal");
    expect(wrapIpv6("*")).toBe("*");
    expect(wrapIpv6("")).toBe("");
  });
});
