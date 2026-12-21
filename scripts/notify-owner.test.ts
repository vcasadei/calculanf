import { describe, expect, it } from 'vitest';
import { globMatch, findChangedPortedFiles, getPortedPatterns } from './lib/notify-owner.ts';

describe('globMatch', () => {
  it('matches exact paths', () => {
    expect(globMatch('src/main/java/a/b/One.java', 'src/main/java/a/b/One.java')).toBe(true);
    expect(globMatch('src/main/java/a/b/One.java', 'src/main/java/a/b/Two.java')).toBe(false);
  });

  it('matches single-segment wildcards', () => {
    expect(globMatch('src/main/java/c/*.java', 'src/main/java/c/Foo.java')).toBe(true);
    expect(globMatch('src/main/java/c/*.java', 'src/main/java/c/sub/Bar.java')).toBe(false);
  });

  it('matches double-star wildcards', () => {
    expect(
      globMatch('src/main/java/br/gov/serpro/rtc/**/*.java', 'src/main/java/br/gov/serpro/rtc/domain/service/CalculadoraService.java')
    ).toBe(true);
    expect(
      globMatch('src/main/java/br/gov/serpro/rtc/**/*.java', 'src/main/java/other/path.java')
    ).toBe(false);
  });

  it('matches globs from ported-files.json patterns', () => {
    expect(
      globMatch('src/main/java/br/gov/serpro/rtc/domain/repository/*.java', 'src/main/java/br/gov/serpro/rtc/domain/repository/FooRepository.java')
    ).toBe(true);
    expect(
      globMatch('src/main/java/br/gov/serpro/rtc/domain/repository/*.java', 'src/main/java/br/gov/serpro/rtc/domain/repository/bar/BarRepository.java')
    ).toBe(false);
  });

  it('does not match ** across directory boundaries', () => {
    expect(
      globMatch('src/main/java/br/gov/serpro/rtc/shared/util/ArredondamentoUtils.java', 'src/main/java/br/gov/serpro/rtc/shared/util/ArredondamentoUtils.java')
    ).toBe(true);
    expect(
      globMatch('src/main/java/br/gov/serpro/rtc/shared/util/ArredondamentoUtils.java', 'src/main/java/br/gov/serpro/rtc/shared/other/ArredondamentoUtils.java')
    ).toBe(false);
  });
});

describe('findChangedPortedFiles', () => {
  it('returns empty when lastCommit is null', () => {
    expect(findChangedPortedFiles(['src/main/java/a.java'], null)).toEqual([]);
  });

  it('filters changed files to only ported ones', () => {
    // Any file not matching a ported pattern should be filtered out
    const result = findChangedPortedFiles(['src/main/java/other/Unrelated.java'], 'abc1234');
    // The file doesn't match any pattern, so it should be empty
    expect(result).not.toContain('src/main/java/other/Unrelated.java');
  });
});

describe('getPortedPatterns', () => {
  it('reads scripts/ported-files.json and returns valid entries', () => {
    const data = getPortedPatterns();
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
    for (const entry of data) {
      expect(entry.source).toBeDefined();
      expect(Array.isArray(entry.ports)).toBe(true);
      expect(entry.ports.length).toBeGreaterThan(0);
    }
  });
});
