import {
  estimateGridColumns,
  nextIndexForKey,
} from './use-composite-navigation';

describe('nextIndexForKey', () => {
  describe('vertical listbox', () => {
    it('moves up and down', () => {
      expect(nextIndexForKey(2, 'ArrowUp', 'vertical', 1, 5)).toBe(1);
      expect(nextIndexForKey(2, 'ArrowDown', 'vertical', 1, 5)).toBe(3);
    });

    it('clamps at ends', () => {
      expect(nextIndexForKey(0, 'ArrowUp', 'vertical', 1, 5)).toBe(0);
      expect(nextIndexForKey(4, 'ArrowDown', 'vertical', 1, 5)).toBe(4);
    });

    it('ignores horizontal arrows', () => {
      expect(nextIndexForKey(2, 'ArrowLeft', 'vertical', 1, 5)).toBeNull();
      expect(nextIndexForKey(2, 'ArrowRight', 'vertical', 1, 5)).toBeNull();
    });

    it('supports Home and End', () => {
      expect(nextIndexForKey(3, 'Home', 'vertical', 1, 5)).toBe(0);
      expect(nextIndexForKey(1, 'End', 'vertical', 1, 5)).toBe(4);
    });
  });

  describe('layout grid', () => {
    // 3 columns, 6 items:
    // 0 1 2
    // 3 4 5
    it('moves in 2D', () => {
      expect(nextIndexForKey(1, 'ArrowLeft', 'grid', 3, 6)).toBe(0);
      expect(nextIndexForKey(1, 'ArrowRight', 'grid', 3, 6)).toBe(2);
      expect(nextIndexForKey(1, 'ArrowDown', 'grid', 3, 6)).toBe(4);
      expect(nextIndexForKey(4, 'ArrowUp', 'grid', 3, 6)).toBe(1);
    });

    it('does not wrap past row edges', () => {
      expect(nextIndexForKey(0, 'ArrowLeft', 'grid', 3, 6)).toBe(0);
      expect(nextIndexForKey(2, 'ArrowRight', 'grid', 3, 6)).toBe(2);
    });

    it('Home/End move within the row', () => {
      expect(nextIndexForKey(4, 'Home', 'grid', 3, 6)).toBe(3);
      expect(nextIndexForKey(3, 'End', 'grid', 3, 6)).toBe(5);
    });
  });
});

describe('estimateGridColumns', () => {
  it('returns at least 1', () => {
    expect(estimateGridColumns(0, 100)).toBe(1);
  });

  it('estimates columns from width', () => {
    expect(estimateGridColumns(332, 100, 16)).toBe(3);
  });
});

describe('select-or-open contract', () => {
  it('opens only when item is already selected', () => {
    const selected = new Set<string>(['a']);
    const activate = jest.fn();
    const select = jest.fn();

    const handleClick = (id: string) => {
      if (selected.has(id)) {
        activate(id);
        return;
      }
      select(id);
    };

    handleClick('b');
    expect(select).toHaveBeenCalledWith('b');
    expect(activate).not.toHaveBeenCalled();

    handleClick('a');
    expect(activate).toHaveBeenCalledWith('a');
  });
});
