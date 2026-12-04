library ieee;
use ieee.std_logic_1164.all;
entity blink is
  port (clk : in std_logic; led : out std_logic);
end entity;
architecture rtl of blink is
  signal cnt : unsigned(23 downto 0) := (others => '0'); -- counter
begin
  process(clk) begin
    if rising_edge(clk) then cnt <= cnt + 1; end if;
  end process;
  led <= cnt(23);
end architecture;
