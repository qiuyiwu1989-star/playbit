ENTRY(_start)
SECTIONS {
  . = 0x08000000;
  .rom : { KEEP(*(.entry)) *(.text*) *(.rodata*) }
  .bss 0x02000000 (NOLOAD) : { *(.bss*) *(COMMON) }
  /DISCARD/ : { *(.ARM.exidx*) *(.ARM.extab*) *(.comment) *(.note*) }
}
