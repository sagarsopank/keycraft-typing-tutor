import React, { useEffect, useMemo, useState } from 'react';
import { Check, Search, Type } from 'lucide-react';
import {
  FONT_OPTIONS,
  FONT_PICKER_CATEGORIES,
  FontCategory,
  FontFamilyPreference,
  getFontOption
} from '../utils/fontRegistry';
import { loadFontPickerPreviews } from '../utils/fontLoader';
import { cn } from '@/src/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/src/components/ui/dialog';
import { Input } from '@/src/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { ScrollArea } from '@/src/components/ui/scroll-area';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';

interface FontPickerModalProps {
  isOpen: boolean;
  selectedFont: FontFamilyPreference;
  onSelectFont: (fontId: FontFamilyPreference) => void;
  onClose: () => void;
}

export const FontPickerModal: React.FC<FontPickerModalProps> = ({
  isOpen,
  selectedFont,
  onSelectFont,
  onClose
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<
    'All' | Exclude<FontCategory, 'Default'>
  >('All');
  const [hoveredFont, setHoveredFont] = useState<FontFamilyPreference | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    loadFontPickerPreviews();
    setHoveredFont(null);
    setSearchQuery('');
    setActiveCategory('All');
  }, [isOpen]);

  const effectiveSelectedFont =
    selectedFont === 'default' ? 'raleway' : selectedFont;

  const filteredFonts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FONT_OPTIONS.filter((opt) => {
      if (opt.id === 'default') return false;
      if (activeCategory !== 'All' && opt.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        opt.label.toLowerCase().includes(q) ||
        opt.category.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, activeCategory]);

  const previewMeta = getFontOption(hoveredFont ?? effectiveSelectedFont);

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-[760px] max-h-[90dvh] flex flex-col gap-5 rounded-2xl border border-border p-5 sm:p-6 overflow-hidden">
        <DialogHeader className="flex-row items-center gap-3 pb-3 border-b border-border text-left">
          <div className="size-9 rounded-xl bg-accent text-accent-foreground border border-border flex items-center justify-center shrink-0">
            <Type className="size-4" />
          </div>
          <div className="flex flex-col gap-0.5 min-w-0 pr-6">
            <DialogTitle className="text-lg sm:text-xl font-semibold text-foreground truncate">
              Practice font
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground leading-relaxed mt-1">
              Choose how typing text looks. Menus and navigation keep their standard font.
            </DialogDescription>
          </div>
        </DialogHeader>

        {/* Search Input */}
        <div className="relative">
          <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search fonts, such as Space Mono or OpenDyslexic"
            aria-label="Search fonts"
            className="pl-9 h-11 text-sm"
          />
        </div>

        {/* Live Font Preview Strip */}
        <div className="px-4 py-4 rounded-xl border border-border bg-muted/40 flex flex-col justify-between gap-3">
          <Badge variant="outline" className="w-fit text-xs font-medium">
            Preview: {previewMeta.label}
          </Badge>
          <span
            style={{
              fontFamily: previewMeta.cssFamily,
              fontSynthesisWeight: previewMeta.hasBold ? 'auto' : 'none'
            }}
            className="text-lg sm:text-xl text-foreground leading-relaxed break-words"
          >
            Aa Bb Jj Ff 0123 !@# — Type smoothly
          </span>
        </div>

        {/* Category Tabs + Scrollable Font Listbox Grid */}
        <Tabs
          value={activeCategory}
          onValueChange={(value) =>
            setActiveCategory(value as 'All' | Exclude<FontCategory, 'Default'>)
          }
          className="flex flex-col gap-3 min-h-0 flex-1"
        >
          <TabsList className="w-full group-data-horizontal/tabs:h-auto flex-wrap justify-start gap-1 bg-muted/70 p-1">
            {FONT_PICKER_CATEGORIES.map((cat) => (
              <TabsTrigger key={cat} value={cat} className="text-sm font-medium px-3 py-2 min-h-10 flex-initial">
                {cat}
              </TabsTrigger>
            ))}
          </TabsList>

          {FONT_PICKER_CATEGORIES.map((cat) => (
            <TabsContent key={cat} value={cat} className="mt-0 flex-1 min-h-0">
              {activeCategory === cat && (
                <ScrollArea className="h-[min(250px,32dvh)] sm:h-[300px] pr-2">
                  <div
                    role="group"
                    aria-label="Available fonts"
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-1"
                  >
                    {filteredFonts.length === 0 ? (
                      <div className="col-span-full py-10 text-center text-sm font-medium text-muted-foreground">
                        No matching fonts for &ldquo;{searchQuery}&rdquo;.
                      </div>
                    ) : (
                      filteredFonts.map((opt) => {
                        const isSelected = effectiveSelectedFont === opt.id;
                        const isDefaultFont = opt.id === 'raleway';
                        return (
                          <Button
                            key={opt.id}
                            type="button"
                            variant="outline"
                            aria-pressed={isSelected}
                            onMouseEnter={() => setHoveredFont(opt.id)}
                            onFocus={() => setHoveredFont(opt.id)}
                            onMouseLeave={() => setHoveredFont(null)}
                            onClick={() => {
                              onSelectFont(opt.id);
                              onClose();
                            }}
                            className={cn(
                              'min-h-16 h-auto w-full justify-between gap-2 px-4 py-3 rounded-xl text-left font-normal',
                              isSelected &&
                                'border-primary bg-accent text-accent-foreground ring-1 ring-primary'
                            )}
                          >
                            <div className="min-w-0 flex-1 flex flex-col items-start">
                              <span
                                style={{
                                  fontFamily: opt.cssFamily,
                                  fontSynthesisWeight: opt.hasBold ? 'auto' : 'none'
                                }}
                                className="text-sm font-semibold truncate w-full leading-snug text-foreground"
                              >
                                {opt.label}
                              </span>
                              <span className="text-xs font-normal text-muted-foreground mt-1 flex items-center gap-1.5">
                                <span>{opt.category}</span>
                                {isDefaultFont && (
                                  <span className="px-1.5 py-0 rounded bg-primary/15 text-primary text-[9px] font-extrabold tracking-wide">
                                    Default
                                  </span>
                                )}
                              </span>
                            </div>
                            {isSelected && (
                              <Check
                                data-icon="inline-end"
                                className="kc-accent-text shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </Button>
                        );
                      })
                    )}
                  </div>
                </ScrollArea>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
