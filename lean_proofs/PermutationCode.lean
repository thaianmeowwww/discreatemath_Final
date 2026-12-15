/-!
  Hệ thống khảo thí (Đề tài 17 - Toán rời rạc VJU)
  Hình thức hóa Cận kiểu Singleton cho Mã hoán vị (Lean 4 v4.12.0 thuần, chứng minh đầy đủ):
  Nếu C là danh sách các hoán vị trên Fin q có khoảng cách Hamming
  tối thiểu d (1 ≤ d ≤ q), thì ánh xạ chiếu tiền tố độ dài q - d + 1 là đơn ánh.
-/

namespace KhaoThi

/-- Giai thừa trên số tự nhiên -/
def fact : Nat → Nat
  | 0 => 1
  | n + 1 => (n + 1) * fact n

theorem fact_pos (n : Nat) : 0 < fact n := by
  induction n with
  | zero => decide
  | succ n ih => exact Nat.mul_pos (Nat.succ_pos n) ih

/-- Chỉnh hợp A(n, k) = n * (n - 1) * ... * (n - k + 1) -/
def permCount : Nat → Nat → Nat
  | _, 0 => 1
  | 0, _ + 1 => 0
  | n + 1, k + 1 => (n + 1) * permCount n k

/-- Liên hệ A(q, q - d + 1) * (d - 1)! = q! -/
theorem permCount_mul_fact (q k : Nat) (hk : k ≤ q) :
    permCount q k * fact (q - k) = fact q := by
  induction k generalizing q with
  | zero =>
    simp [permCount, fact]
  | succ k ih =>
    cases q with
    | zero => omega
    | succ q =>
      simp only [permCount, Nat.succ_sub_succ_eq_sub]
      have hk' : k ≤ q := Nat.le_of_succ_le_succ hk
      calc
        (q + 1) * permCount q k * fact (q - k)
            = (q + 1) * (permCount q k * fact (q - k)) := Nat.mul_assoc _ _ _
        _ = (q + 1) * fact q := by rw [ih q hk']
        _ = fact (q + 1) := rfl

/-- Cấu trúc hoán vị trên Fin q -/
structure Perm (q : Nat) where
  toFun : Fin q → Fin q
  invFun : Fin q → Fin q
  left_inv : ∀ x, invFun (toFun x) = x
  right_inv : ∀ y, toFun (invFun y) = y

theorem Perm.injective {q : Nat} (π : Perm q) {x y : Fin q} (h : π.toFun x = π.toFun y) : x = y := by
  have h1 := congrArg π.invFun h
  rw [π.left_inv, π.left_inv] at h1
  exact h1

/-- Đếm số vị trí < m mà π(i) ≠ σ(i) -/
def hammingPrefix {q : Nat} (π σ : Perm q) : Nat → Nat
  | 0 => 0
  | m + 1 =>
    hammingPrefix π σ m +
      if h : m < q then
        if π.toFun ⟨m, h⟩ ≠ σ.toFun ⟨m, h⟩ then 1 else 0
      else 0

/-- Khoảng cách Hamming đầy đủ trên Fin q -/
def hammingDist {q : Nat} (π σ : Perm q) : Nat :=
  hammingPrefix π σ q

/-- Bổ đề 1: Số vị trí khác nhau trên đoạn [m, n) không vượt quá n - m -/
theorem hammingPrefix_diff_le {q : Nat} (π σ : Perm q) (m n : Nat) (hmn : m ≤ n) :
    hammingPrefix π σ n - hammingPrefix π σ m ≤ n - m := by
  induction n with
  | zero =>
    have hm : m = 0 := by omega
    subst hm
    simp
  | succ n ih =>
    by_cases h : m ≤ n
    · have step : hammingPrefix π σ (n + 1) ≤ hammingPrefix π σ n + 1 := by
        simp only [hammingPrefix]
        split
        · split <;> omega
        · omega
      have hih := ih h
      omega
    · have hm : m = n + 1 := by omega
      subst hm
      simp

/-- Bổ đề 2: Nếu π và σ trùng nhau trên k vị trí đầu thì hammingPrefix π σ k = 0 -/
theorem hammingPrefix_zero_of_agree {q : Nat} (π σ : Perm q) (k : Nat) (hk : k ≤ q)
    (hagree : ∀ (i : Nat) (hi : i < k), π.toFun ⟨i, Nat.lt_of_lt_of_le hi hk⟩ = σ.toFun ⟨i, Nat.lt_of_lt_of_le hi hk⟩) :
    hammingPrefix π σ k = 0 := by
  induction k with
  | zero => rfl
  | succ k ih =>
    simp only [hammingPrefix]
    have hk' : k ≤ q := Nat.le_of_succ_le hk
    have hprev := ih hk' (fun i hi => hagree i (Nat.lt_succ_of_lt hi))
    have hcurr := hagree k (Nat.lt_succ_self k)
    simp [hprev, hcurr]

/-- Bổ đề cốt lõi: Trùng tiền tố độ dài q - d + 1 thì d_H(π, σ) < d -/
theorem hammingDist_lt_of_prefix_agree {q d : Nat} (hd : d ≤ q) (hd1 : 1 ≤ d)
    (π σ : Perm q)
    (hagree : ∀ (i : Nat) (hi : i < q - d + 1),
      π.toFun ⟨i, by omega⟩ = σ.toFun ⟨i, by omega⟩) :
    hammingDist π σ < d := by
  unfold hammingDist
  have h0 := hammingPrefix_zero_of_agree π σ (q - d + 1) (by omega) hagree
  have htail := hammingPrefix_diff_le π σ (q - d + 1) q (by omega)
  omega

/-- Tiền tố độ dài k của hoán vị π dưới dạng danh sách các phần tử thuộc Fin q -/
def prefixList {q : Nat} (π : Perm q) : Nat → List (Fin q)
  | 0 => []
  | k + 1 =>
    if h : k < q then
      prefixList π k ++ [π.toFun ⟨k, h⟩]
    else
      prefixList π k

theorem prefixList_length {q : Nat} (π : Perm q) (k : Nat) (hk : k ≤ q) :
    (prefixList π k).length = k := by
  induction k with
  | zero => rfl
  | succ k ih =>
    simp only [prefixList, dif_pos (Nat.lt_of_lt_of_le (Nat.lt_succ_self k) hk), List.length_append, List.length_singleton]
    rw [ih (Nat.le_of_succ_le hk)]

theorem prefixList_eq_implies_agree {q : Nat} (π σ : Perm q) (k : Nat) (hk : k ≤ q)
    (heq : prefixList π k = prefixList σ k) :
    ∀ (i : Nat) (hi : i < k), π.toFun ⟨i, Nat.lt_of_lt_of_le hi hk⟩ = σ.toFun ⟨i, Nat.lt_of_lt_of_le hi hk⟩ := by
  induction k with
  | zero => intro i hi; omega
  | succ k ih =>
    have hk_lt : k < q := Nat.lt_of_lt_of_le (Nat.lt_succ_self k) hk
    simp only [prefixList, dif_pos hk_lt] at heq
    have hlen : (prefixList π k).length = (prefixList σ k).length := by
      rw [prefixList_length π k (Nat.le_of_succ_le hk), prefixList_length σ k (Nat.le_of_succ_le hk)]
    have hsplit := List.append_inj heq hlen
    have hhead := hsplit.1
    have htail : π.toFun ⟨k, hk_lt⟩ = σ.toFun ⟨k, hk_lt⟩ := by
      have h2 := hsplit.2
      injection h2
    intro i hi
    by_cases hik : i < k
    · exact ih (Nat.le_of_succ_le hk) hhead i hik
    · have hik_eq : i = k := by omega
      subst hik_eq
      exact htail

/-- Định lý chính (M6): Nếu mã hoán vị C có khoảng cách tối thiểu d,
    thì chiếu tiền tố độ dài q - d + 1 là đơn ánh -/
theorem singleton_prefix_injective {q d : Nat} (hd : d ≤ q) (hd1 : 1 ≤ d)
    (C : List (Perm q))
    (hdist : ∀ π ∈ C, ∀ σ ∈ C, π ≠ σ → d ≤ hammingDist π σ) :
    ∀ π ∈ C, ∀ σ ∈ C, prefixList π (q - d + 1) = prefixList σ (q - d + 1) → π = σ := by
  intro π hπ σ hσ hpref
  by_cases hne : π = σ
  · exact hne
  · exfalso
    have hge := hdist π hπ σ hσ hne
    have hagree := prefixList_eq_implies_agree π σ (q - d + 1) (by omega) hpref
    have hlt := hammingDist_lt_of_prefix_agree hd hd1 π σ hagree
    omega

end KhaoThi
