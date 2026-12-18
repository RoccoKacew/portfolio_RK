// g++ -std=c++17 -O2 huffman.cpp -o huffman && ./huffman < sample.txt
#include <array>
#include <cstdint>
#include <functional>
#include <iostream>
#include <queue>
#include <vector>
using Size = std::uint64_t;

class Histogram {
 public:
  void append(unsigned char c) { ++counts[c]; }
  Size payload_bits() const {
    std::priority_queue<Size, std::vector<Size>, std::greater<Size>> heap;
    for (Size count : counts) if (count) heap.push(count);
    if (heap.size() == 1) return heap.top();
    Size cost = 0;
    // Every merge deepens both subtrees by one bit.
    while (heap.size() > 1) {
      Size first = heap.top(); heap.pop();
      Size merged = first + heap.top(); heap.pop();
      heap.push(merged);
      cost += merged;
    }
    return cost;
  }
 private:
  std::array<Size, 256> counts{};
};

int main() {
  Histogram histogram;
  char byte;
  while (std::cin.get(byte)) histogram.append(static_cast<unsigned char>(byte));
  std::cout << histogram.payload_bits() << '\n';
  return std::cin.bad() ? 1 : 0;
}
