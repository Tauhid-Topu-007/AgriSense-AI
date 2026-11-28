"""Classifier wrapper that label-encodes targets so boosters (which need ints) and
sklearn models expose the same string `classes_` at inference time."""
import numpy as np
from sklearn.base import BaseEstimator, ClassifierMixin, clone
from sklearn.preprocessing import LabelEncoder


class LabelEncodedClassifier(BaseEstimator, ClassifierMixin):
    def __init__(self, estimator=None):
        self.estimator = estimator

    def fit(self, X, y):
        self.le_ = LabelEncoder().fit(y)
        self.estimator_ = clone(self.estimator).fit(X, self.le_.transform(y))
        self.classes_ = self.le_.classes_
        return self

    def predict(self, X):
        return self.le_.inverse_transform(np.asarray(self.estimator_.predict(X)).ravel().astype(int))

    def predict_proba(self, X):
        return self.estimator_.predict_proba(X)
