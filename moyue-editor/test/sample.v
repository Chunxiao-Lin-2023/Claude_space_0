`timescale 1ns / 1ps
// 简单的 AXI-Stream 计数器 —— Verilog 示例
module axis_counter #(
    parameter integer WIDTH = 16
) (
    input  wire             clk,
    input  wire             rst_n,
    input  wire             s_valid,
    output reg  [WIDTH-1:0] count,
    output wire             overflow
);
    localparam MAX = {WIDTH{1'b1}};

    always @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin
            count <= {WIDTH{1'b0}};
        end else if (s_valid) begin
            count <= count + 1'b1;   // 累加
        end
    end

    assign overflow = (count == MAX);
endmodule
