import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, X } from 'lucide-react';

export interface SelectOption {
  value: string | number;
  label: string;
  sublabel?: string;
  subLabel?: string;
  disabled?: boolean;
}

interface SearchableSelectProps {
  options: SelectOption[];
  value: string | number | '' | undefined | null;
  onChange: (value: string | number) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  allowClear?: boolean;
  className?: string;
  style?: React.CSSProperties;
  dropDirection?: 'auto' | 'down' | 'up';
  compact?: boolean;
  darkSurface?: boolean;
}

export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'Seleccionar...',
  disabled = false,
  required = false,
  allowClear = true,
  className = '',
  style,
  dropDirection = 'auto',
  compact = false,
  darkSurface = false,
}: SearchableSelectProps) {
  const selectedOption = options.find((opt) => String(opt.value) === String(value));

  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState(selectedOption?.label ?? '');
  const [isFiltering, setIsFiltering] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [dropUp, setDropUp] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const optionsListRef = useRef<HTMLDivElement>(null);
  const justSelectedRef = useRef(false);

  useEffect(() => {
    if (!isOpen || !isFiltering) {
      setInputText(selectedOption?.label ?? '');
    }
  }, [value, selectedOption?.label, isOpen, isFiltering]);

  useEffect(() => {
    if (isOpen && containerRef.current) {
      if (dropDirection === 'down') {
        setDropUp(false);
        return;
      }
      if (dropDirection === 'up') {
        setDropUp(true);
        return;
      }
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setDropUp(spaceBelow < 220 && spaceAbove >= 260 && spaceAbove > spaceBelow);
    }
  }, [isOpen, dropDirection]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsFiltering(false);
        setInputText(selectedOption?.label ?? '');
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, selectedOption?.label]);

  const filteredOptions = options.filter((opt) => {
    if (!isFiltering || !inputText.trim()) return true;
    const term = inputText.toLowerCase();
    const sub = opt.sublabel ?? opt.subLabel ?? '';
    return opt.label.toLowerCase().includes(term) || sub.toLowerCase().includes(term);
  });

  useEffect(() => {
    if (!isOpen) return;
    if (!isFiltering && selectedOption) {
      const idx = filteredOptions.findIndex((o) => String(o.value) === String(selectedOption.value));
      setHighlightedIndex(idx >= 0 ? idx : 0);
    } else {
      setHighlightedIndex((prev) => {
        if (filteredOptions.length === 0) return 0;
        return prev >= filteredOptions.length ? 0 : prev;
      });
    }
  }, [filteredOptions.length, isOpen, isFiltering, selectedOption?.value]);

  useEffect(() => {
    if (isOpen && optionsListRef.current) {
      const activeEl = optionsListRef.current.children[highlightedIndex] as HTMLElement | undefined;
      activeEl?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex, isOpen]);

  const openDropdown = (selectText = true) => {
    if (disabled) return;
    setIsFiltering(false);
    setIsOpen(true);
    if (selectText) {
      setTimeout(() => {
        try {
          inputRef.current?.select();
        } catch {
          // ignore
        }
      }, 0);
    }
  };

  const handleSelect = (val: string | number) => {
    justSelectedRef.current = true;
    const chosen = options.find((o) => String(o.value) === String(val));
    setInputText(chosen?.label ?? '');
    setIsFiltering(false);
    setIsOpen(false);
    onChange(val);
    setTimeout(() => {
      justSelectedRef.current = false;
    }, 120);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setInputText('');
    setIsFiltering(false);
    onChange('');
    inputRef.current?.focus();
    setIsOpen(true);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputText(val);
    setIsFiltering(true);
    setHighlightedIndex(0);
    if (!isOpen) setIsOpen(true);
    if (!val.trim() && allowClear && value !== undefined && value !== null && value !== '') {
      onChange('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      openDropdown(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1 < filteredOptions.length ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : Math.max(0, filteredOptions.length - 1)));
    } else if (e.key === 'Enter') {
      if (isOpen) {
        e.preventDefault();
        e.stopPropagation();
        if (filteredOptions[highlightedIndex] && !filteredOptions[highlightedIndex].disabled) {
          handleSelect(filteredOptions[highlightedIndex].value);
        }
      }
    } else if (e.key === 'Escape') {
      if (isOpen) {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
        setIsFiltering(false);
        setInputText(selectedOption?.label ?? '');
      }
    } else if (e.key === 'Tab') {
      if (isOpen && isFiltering && filteredOptions[highlightedIndex] && !filteredOptions[highlightedIndex].disabled) {
        handleSelect(filteredOptions[highlightedIndex].value);
      } else {
        setIsOpen(false);
        setIsFiltering(false);
        setInputText(selectedOption?.label ?? '');
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`} style={style}>
      {/* Campo combobox directo estilo TrazaLac: escribe y filtra al instante sin segundo clic */}
      <div
        onClick={() => {
          if (!disabled && !isOpen) {
            inputRef.current?.focus();
            openDropdown(true);
          }
        }}
        className={`flex items-center justify-between gap-1.5 rounded-lg border transition-all ${
          compact ? 'h-8 px-2.5' : 'h-[38px] px-3'
        } ${
          darkSurface
            ? `bg-slate-800 text-white ${isOpen ? 'border-emerald-500 ring-2 ring-emerald-500/25' : 'border-slate-700 hover:border-slate-600'}`
            : `bg-[var(--bg-card)] text-[var(--text-main)] ${
                isOpen
                  ? 'border-emerald-600 ring-2 ring-emerald-600/20'
                  : 'border-[var(--border-table-head)] hover:border-emerald-500/70'
              }`
        } ${disabled ? 'opacity-55 cursor-not-allowed' : 'cursor-text'}`}
      >
        <input
          ref={inputRef}
          type="text"
          value={inputText}
          onChange={handleInputChange}
          onFocus={() => {
            if (!disabled && !justSelectedRef.current) {
              openDropdown(true);
            }
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (!disabled && !isOpen) {
              openDropdown(true);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          required={required && !selectedOption}
          autoComplete="off"
          className={`w-full flex-1 min-w-0 bg-transparent border-0 outline-none ${
            compact ? 'text-xs' : 'text-[13.5px]'
          } ${selectedOption && !isFiltering ? 'font-semibold' : 'font-normal'} ${
            darkSurface ? 'text-white placeholder:text-slate-400' : 'text-[var(--text-main)] placeholder:text-[var(--text-muted)]'
          }`}
        />

        <div className="flex items-center gap-1 shrink-0">
          {allowClear && (selectedOption || inputText) && !disabled && (
            <button
              type="button"
              tabIndex={-1}
              onMouseDown={handleClear}
              className="p-0.5 text-[var(--text-muted)] hover:text-rose-500 transition-colors cursor-pointer"
              title="Limpiar selección"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (disabled) return;
              if (isOpen) {
                setIsOpen(false);
                setIsFiltering(false);
                setInputText(selectedOption?.label ?? '');
              } else {
                inputRef.current?.focus();
                openDropdown(true);
              }
            }}
            className={`p-0.5 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${
                darkSurface ? 'text-slate-400' : 'text-[var(--text-muted)]'
              } ${isOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Lista desplegable */}
      {isOpen && (
        <div
          className={`absolute left-0 right-0 rounded-lg border shadow-xl z-[99999] overflow-hidden ${
            dropUp ? 'bottom-full mb-1.5' : 'top-full mt-1'
          } ${
            darkSurface
              ? 'bg-slate-800 border-slate-700 text-slate-100'
              : 'bg-[var(--bg-card)] border-[var(--border-table-head)] text-[var(--text-main)]'
          }`}
        >
          <div ref={optionsListRef} className="max-h-60 overflow-y-auto py-1">
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-3 text-center text-xs text-[var(--text-muted)]">
                No se encontraron coincidencias
              </div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = String(opt.value) === String(value);
                const isHighlighted = idx === highlightedIndex;
                const sub = opt.sublabel ?? opt.subLabel;
                return (
                  <div
                    key={opt.value}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      if (!opt.disabled) handleSelect(opt.value);
                    }}
                    onMouseEnter={() => {
                      if (!opt.disabled) setHighlightedIndex(idx);
                    }}
                    className={`px-3.5 py-2 flex items-center justify-between gap-2 text-[13px] transition-colors ${
                      opt.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                    } ${
                      isSelected
                        ? darkSurface
                          ? 'bg-emerald-600/25 text-emerald-300'
                          : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                        : isHighlighted
                        ? darkSurface
                          ? 'bg-slate-700/80'
                          : 'bg-[var(--bg-subtle)]'
                        : ''
                    }`}
                  >
                    <div className="flex flex-col min-w-0">
                      <span className={`truncate ${isSelected ? 'font-bold' : 'font-medium'}`}>{opt.label}</span>
                      {sub && (
                        <span
                          className={`text-[11px] truncate ${
                            isSelected
                              ? darkSurface
                                ? 'text-emerald-300/80'
                                : 'text-emerald-600 dark:text-emerald-400'
                              : darkSurface
                              ? 'text-slate-400'
                              : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {sub}
                        </span>
                      )}
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
