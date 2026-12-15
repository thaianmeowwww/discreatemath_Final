suppressPackageStartupMessages(library(mirt))
set.seed(42)
resp <- as.matrix(read.csv("data/irt_sim_2000x60.csv"))
stopifnot(identical(dim(resp), c(2000L,60L)), all(resp %in% 0:1))
# Independently compute quadrature for the standard normal (Jacobi matrix).
J <- matrix(0, 21, 21)
J[cbind(1:20, 2:21)] <- sqrt(1:20)
rule <- eigen(J + t(J), symmetric=TRUE)
nodes <- matrix(rev(rule$values), ncol=1)
weights <- rev(rule$vectors[1,]^2)
save_fit <- function(mod, prefix) {
  stopifnot(extract.mirt(mod,"converged"))
  coefs <- coef(mod, IRTpars=TRUE, simplify=TRUE)$items
  theta <- fscores(mod, method="MAP")[,1]
  stopifnot(length(theta)==2000, nrow(coefs)==60)
  write.csv(data.frame(item_index=1:60, a_mirt=coefs[,"a"], b_mirt=coefs[,"b"]),
            paste0(prefix, "_items_output.csv"), row.names=FALSE)
  write.csv(data.frame(theta_mirt=theta), paste0(prefix, "_thetas_output.csv"), row.names=FALSE)
  cat(prefix, as.character(packageVersion("mirt")), "iterations", extract.mirt(mod,"iterations"),"\n")
}
mod <- mirt(resp, 1, itemtype="2PL", verbose=FALSE, TOL=1e-7, quadpts=21,
            technical=list(customTheta=nodes, customPriorFun=function(Theta, Etable) weights,
                           NCYCLES=1000))
save_fit(mod, "benchmarks/mirt")
# Also verify against mirt's standard integration grid at the same tolerance.
standard <- mirt(resp, 1, itemtype="2PL", verbose=FALSE, TOL=1e-7)
save_fit(standard, "benchmarks/standard")
