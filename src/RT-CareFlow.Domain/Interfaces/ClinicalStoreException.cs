namespace RT_CareFlow.Domain.Interfaces;

public abstract class ClinicalStoreException(string message, Exception? innerException = null)
    : Exception(message, innerException);
