#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>
uint32_t combine(uint32_t a, uint32_t b) {
    return a + b;
}
int main(void) {
    uint32_t value = UINT32_C(0x12345678);
    const unsigned char *p = (const unsigned char *)&value;
    printf("0x12345678 bytes:");
    for (size_t i = 0; i < sizeof value; ++i) {
        printf(" %02x", (unsigned int)p[i]);
    }
    printf("\ncombine=%" PRIu32 "\n", combine(UINT32_C(20), UINT32_C(22)));
    return 0;
}
