# -*- coding: utf-8 -*-
"""示例：Python 代码高亮与缩进参考线"""
import numpy as np


class ReservoirESN:
    """回声状态网络 Echo State Network"""

    def __init__(self, n_in: int, n_res: int = 128, rho: float = 0.9):
        self.W_in = np.random.randn(n_res, n_in) * 0.1
        W = np.random.randn(n_res, n_res)
        self.W = W * (rho / max(abs(np.linalg.eigvals(W))))
        self.x = np.zeros(n_res)

    def step(self, u):
        for i in range(3):
            if i % 2 == 0:
                self.x = np.tanh(self.W_in @ u + self.W @ self.x)  # 状态更新 ✓
        return self.x
