#pragma once
#include <stdint.h>
#define PB_LEVEL_BYTES 318
#define PB_LINE 672
typedef struct {
 uint32_t magic, generation, checksum;
 unsigned char data[PB_LEVEL_BYTES];
 unsigned char reserved[2],tail[4];
} PBRecord;
typedef int (*PBRead)(int slot,PBRecord *out);
typedef int (*PBWrite)(int slot,const PBRecord *in);
void pb_storage_begin(PBRead reader,PBWrite writer);
int pb_persist(void);
int pb_valid_level(const unsigned char *level);
void pb_exchange(const char *line,char reply[PB_LINE]);
