#pragma once
// Buttons use the same masks as Studio. LCD drivers may consume one RGB565 row at a time.
void pb_boot(void);
void pb_tick(int buttons);
void pb_scanline(unsigned y,unsigned short out[240]);
int pb_mode(void);
int pb_position(void);
int pb_lives(void);
int pb_gems(void);
int pb_won(void);
int pb_setting(int index);
int pb_selection(void);
char pb_cell(int index);
void pb_save(void);
void pb_restore(void);
void pb_export_level(unsigned char out[318]);
void pb_import_level(const unsigned char data[318]);
