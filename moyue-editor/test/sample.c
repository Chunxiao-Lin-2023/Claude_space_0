#include <stdio.h>
#include <stdint.h>

/* 定点乘法：Q1.15 */
static inline int16_t q15_mul(int16_t a, int16_t b) {
    int32_t p = (int32_t)a * b;
    return (int16_t)((p + (1 << 14)) >> 15);
}

int main(void) {
    for (int i = 0; i < 4; ++i) {
        printf("结果[%d] = %d\n", i, q15_mul(i * 1000, 16384));
    }
    return 0;
}
