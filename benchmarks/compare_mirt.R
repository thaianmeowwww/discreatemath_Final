# Đối chứng mô hình 2PL-IRT (N4): 2.000 thí sinh x 60 câu hỏi (seed = 42)
# Yêu cầu cài gói mirt: install.packages("mirt")

suppressPackageStartupMessages({
  library(mirt)
})

set.seed(42)
n_students <- 2000
n_items <- 60

# Đọc ma trận phản hồi xuất từ Python (data/irt_sim_2000x60.csv) nếu có, hoặc tự mô phỏng
sim_path <- "data/irt_sim_2000x60.csv"
if (file.exists(sim_path)) {
  resp <- as.matrix(read.csv(sim_path, header = TRUE))
} else {
  a_true <- runif(n_items, 0.6, 2.0)
  d_true <- rnorm(n_items, 0, 1)
  resp <- simdata(a = a_true, d = d_true, N = n_students, itemtype = "2PL")
}

mod <- mirt(resp, 1, itemtype = "2PL", verbose = FALSE)
coefs <- coef(mod, IRTpars = TRUE, simplify = TRUE)$items
thetas_mirt <- fscores(mod, method = "MAP")[, 1]

out_items <- data.frame(
  item_index = seq_len(nrow(coefs)),
  a_mirt = round(coefs[, "a"], 6),
  b_mirt = round(coefs[, "b"], 6)
)
write.csv(out_items, "benchmarks/mirt_items_output.csv", row.names = FALSE)
write.csv(data.frame(theta_mirt = round(thetas_mirt, 6)), "benchmarks/mirt_thetas_output.csv", row.names = FALSE)

cat("Hoan thanh uoc luong 2PL-IRT bang goi mirt (2000 x 60).\n")
