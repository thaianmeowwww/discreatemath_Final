-- File: lean_proofs/PermutationCode.lean (Lean 4 v4.12+, biên dịch độc lập không cần Mathlib)
-- Nội dung: Chứng minh Cận kiểu Singleton cho Mã hoán vị khoảng cách tối thiểu d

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
      induction xs generalizing ys with
      | nil =>
          cases ys with
          | nil => simp [hammingDist]
          | cons _ _ => simp at hlen
      | cons x xs ih =>
          cases ys with
          | nil => simp at hlen
          | cons y ys =>
              simp only [hammingDist, List.length_cons, Nat.sub_zero]
              have h1 : (if x = y then 0 else 1) <= 1 := by split <;> omega
              have h2 := ih ys (by simp at hlen; exact hlen)
              omega
  | k + 1, [], ys, _, _ => by simp [hammingDist]
  | k + 1, _ :: _, [], hlen, _ => by simp at hlen
  | k + 1, x :: xs, y :: ys, hlen, hpref => by
      simp only [prefixProj, List.cons.injEq] at hpref
      obtain ⟨hxy, htail⟩ := hpref
      simp only [hammingDist, hxy, ↓reduceIte, Nat.zero_add, List.length_cons, Nat.succ_sub_succ_eq_sub]
      exact hamming_le_of_prefix_eq k xs ys (by simp at hlen; exact hlen) htail

/-- Định lý chính (Tính đơn ánh của phép chiếu tiền tố trên Mã hoán vị khoảng cách d) -/
theorem singleton_injectivity {alpha : Type} [DecidableEq alpha]
    (xs ys : List alpha) (d : Nat) (hd1 : d >= 1) (hd2 : d <= xs.length)
    (hlen : xs.length = ys.length) (hdist : hammingDist xs ys >= d) :
    prefixProj (xs.length - d + 1) xs ≠ prefixProj (ys.length - d + 1) ys := by
  intro heq
  rw [← hlen] at heq
  have hle := hamming_le_of_prefix_eq (xs.length - d + 1) xs ys hlen heq
  omega
