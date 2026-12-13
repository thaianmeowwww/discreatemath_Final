-- File: lean_proofs/PermutationCode.lean (Lean 4 v4.12+, biên dịch độc lập không cần Mathlib)
-- Nội dung: Chứng minh Cận kiểu Singleton cho Mã hoán vị khoảng cách tối thiểu d (Đề tài 17 - M6)

/-- Phép chiếu giữ lại k tọa độ đầu tiên của một bộ độ dài q -/
def prefixProj {alpha : Type} : (n : Nat) -> List alpha -> List alpha
  | 0, _ => []
  | _, [] => []
  | k + 1, x :: xs => x :: prefixProj k xs

/-- Khoảng cách Hamming giữa hai danh sách cùng độ dài -/
def hammingDist {alpha : Type} [DecidableEq alpha] : List alpha -> List alpha -> Nat
  | [], [] => 0
  | x :: xs, y :: ys => (if x = y then 0 else 1) + hammingDist xs ys
  | _, _ => 0

/-- Bổ đề 1: Nếu hai danh sách bằng nhau trên tiền tố độ dài k thì khoảng cách Hamming <= (độ dài - k) -/
theorem hamming_le_of_prefix_eq {alpha : Type} [DecidableEq alpha] :
    forall (k : Nat) (xs ys : List alpha),
      xs.length = ys.length -> prefixProj k xs = prefixProj k ys ->
      hammingDist xs ys <= xs.length - k
  | 0, xs, ys, hlen, _ => by
      simp [prefixProj]
      induction xs generalizing ys with
      | nil => cases ys <;> simp [hammingDist]
      | cons x xs ih =>
          cases ys with
          | nil => simp at hlen
          | cons y ys =>
              simp [hammingDist]
              have h1 : (if x = y then 0 else 1) <= 1 := by split <;> omega
              have h2 := ih ys (by simp at hlen; exact hlen)
              omega
  | k + 1, [], ys, _, _ => by simp [hammingDist]
  | k + 1, x :: xs, [], hlen, _ => by simp at hlen
  | k + 1, x :: xs, y :: ys, hlen, hpref => by
      simp [prefixProj] at hpref
      rcases hpref with ⟨hxy, htail⟩
      simp [hammingDist, hxy]
      have ih := hamming_le_of_prefix_eq k xs ys (by simp at hlen; exact hlen) htail
      omega

/-- Định lý chính (Tính đơn ánh của phép chiếu tiền tố trên Mã hoán vị khoảng cách d):
    Nếu hai mã đề xs, ys thuộc mã hoán vị có khoảng cách Hamming >= d (với 1 <= d <= xs.length)
    thì tiền tố độ dài (xs.length - d + 1) của chúng bắt buộc phải phân biệt (kéo theo |C| <= q! / (d - 1)!). -/
theorem singleton_injectivity {alpha : Type} [DecidableEq alpha]
    (xs ys : List alpha) (d : Nat) (hd1 : d >= 1) (hd2 : d <= xs.length)
    (hlen : xs.length = ys.length) (hdist : hammingDist xs ys >= d) :
    prefixProj (xs.length - d + 1) xs != prefixProj (ys.length - d + 1) ys := by
  rw [bne_iff_ne]
  intro heq
  rw [← hlen] at heq
  have hle := hamming_le_of_prefix_eq (xs.length - d + 1) xs ys hlen heq
  omega
