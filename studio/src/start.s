.syntax unified
.cpu arm7tdmi
.arm
.section .entry, "ax"
.global _start
_start:
 b init
 .space 188
init:
 mov sp, #0x03000000
 add sp, sp, #0x7e00
 ldr r0, =main
 bx r0
 .ltorg
